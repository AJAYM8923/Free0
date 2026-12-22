"""Atomic, concurrency-safe business logic for swap and giveaway exchanges."""
import uuid

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from apps.listings.models import Listing, ListingStatus, ListingType
from apps.moderation.services import is_blocked_between
from apps.notifications.models import NotificationType
from apps.notifications.services import create_notification

from .models import ACTIVE_EXCHANGE_STATUSES, ExchangeRequest, ExchangeStatus


class ExchangeConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "This exchange conflicts with the current item state."
    default_code = "exchange_conflict"


def base_exchange_queryset():
    return ExchangeRequest.objects.select_related(
        "sender__profile",
        "receiver__profile",
        "requested_item__owner__profile",
        "requested_item__category",
        "offered_item__owner__profile",
        "offered_item__category",
        "conversation",
    ).prefetch_related(
        "requested_item__images",
        "offered_item__images",
    )


def _lock_listings(item_ids: list[uuid.UUID]) -> dict[uuid.UUID, Listing]:
    """Lock Listing rows in deterministic ascending UUID order to avoid deadlocks."""
    unique_sorted = sorted(set(item_ids))
    locked = (
        Listing.objects.select_for_update(of=("self",))
        .select_related("owner")
        .filter(pk__in=unique_sorted)
        .order_by("id")
    )
    return {item.id: item for item in locked}


def _reload_exchange(exchange_id: uuid.UUID) -> ExchangeRequest:
    return base_exchange_queryset().get(pk=exchange_id)


@transaction.atomic
def create_exchange_request(
    *,
    sender,
    requested_item_id: uuid.UUID,
    offered_item_id: uuid.UUID | None = None,
    message: str = "",
) -> ExchangeRequest:
    """Create a validated swap or giveaway request atomically."""
    ids_to_lock = [requested_item_id]
    if offered_item_id is not None:
        ids_to_lock.append(offered_item_id)

    locked_map = _lock_listings(ids_to_lock)
    requested_item = locked_map.get(requested_item_id)
    if (
        requested_item is None
        or requested_item.status == ListingStatus.REMOVED
        or not requested_item.owner.is_active
    ):
        raise ValidationError({"requested_item": "Requested item was not found."})

    if requested_item.owner_id == sender.id:
        raise ValidationError({"requested_item": "You cannot request your own item."})

    if is_blocked_between(sender.id, requested_item.owner_id):
        raise PermissionDenied("You cannot interact with this user.")

    if requested_item.status != ListingStatus.AVAILABLE:
        raise ExchangeConflictError("Requested item is not currently available.")

    request_type = requested_item.listing_type
    offered_item: Listing | None = None

    if request_type == ListingType.SWAP:
        if offered_item_id is None:
            raise ValidationError(
                {"offered_item": "A swap request requires an item to offer in exchange."}
            )
        if offered_item_id == requested_item_id:
            raise ValidationError(
                {"offered_item": "You cannot offer the same item you are requesting."}
            )
        offered_item = locked_map.get(offered_item_id)
        if offered_item is None or offered_item.status == ListingStatus.REMOVED:
            raise ValidationError({"offered_item": "Offered item was not found."})
        if offered_item.owner_id != sender.id:
            raise PermissionDenied("You can only offer an item that you own.")
        if offered_item.status != ListingStatus.AVAILABLE:
            raise ExchangeConflictError("Your offered item is not currently available.")
        if offered_item.listing_type != ListingType.SWAP:
            raise ValidationError(
                {"offered_item": "Only SWAP listings can be offered in a swap request."}
            )
    else:
        if offered_item_id is not None:
            raise ValidationError(
                {"offered_item": "Giveaway requests must not include an offered item."}
            )

    if ExchangeRequest.objects.filter(
        sender=sender,
        requested_item=requested_item,
        status__in=ACTIVE_EXCHANGE_STATUSES,
    ).exists():
        raise ExchangeConflictError("You already have an active request for this item.")

    try:
        exchange = ExchangeRequest.objects.create(
            sender=sender,
            receiver=requested_item.owner,
            offered_item=offered_item,
            requested_item=requested_item,
            request_type=request_type,
            status=ExchangeStatus.PENDING,
            message=message.strip(),
        )
    except IntegrityError as exc:
        raise ExchangeConflictError(
            "You already have an active request for this item."
        ) from exc

    create_notification(
        user_id=requested_item.owner_id,
        notification_type=NotificationType.EXCHANGE_REQUESTED,
        title=f"New {request_type.lower()} request",
        message=f"Someone requested your listing '{requested_item.title}'.",
        related_resource_id=exchange.id,
    )
    return _reload_exchange(exchange.id)


@transaction.atomic
def accept_exchange_request(*, exchange_id: uuid.UUID, actor) -> ExchangeRequest:
    """Accept a pending request, reserve item(s), open chat, and reject conflicts.

    Lock order is ALWAYS Listing(s) ascending by UUID -> ExchangeRequest to avoid deadlocks.
    """
    meta = get_object_or_404(
        ExchangeRequest.objects.values("requested_item_id", "offered_item_id"),
        pk=exchange_id,
    )
    item_ids = [meta["requested_item_id"]]
    if meta["offered_item_id"]:
        item_ids.append(meta["offered_item_id"])

    locked_map = _lock_listings(item_ids)

    exchange = get_object_or_404(
        ExchangeRequest.objects.select_for_update(),
        pk=exchange_id,
    )
    if exchange.receiver_id != actor.id:
        raise PermissionDenied("Only the recipient can accept this request.")
    if is_blocked_between(exchange.sender_id, exchange.receiver_id):
        raise PermissionDenied("Cannot accept an exchange involving a blocked user.")
    if exchange.status != ExchangeStatus.PENDING:
        raise ExchangeConflictError(
            f"Cannot accept a request with status {exchange.status}."
        )

    for item_id in item_ids:
        item = locked_map.get(item_id)
        if item is None or item.status != ListingStatus.AVAILABLE or not item.owner.is_active:
            raise ExchangeConflictError(
                "One or more items in this request are no longer available."
            )

    Listing.objects.filter(pk__in=item_ids).update(
        status=ListingStatus.RESERVED,
        updated_at=timezone.now(),
    )

    exchange.status = ExchangeStatus.ACCEPTED
    exchange.accepted_at = timezone.now()
    exchange.save(update_fields=["status", "accepted_at", "updated_at"])

    conflicting = list(
        ExchangeRequest.objects.filter(status=ExchangeStatus.PENDING)
        .filter(Q(requested_item_id__in=item_ids) | Q(offered_item_id__in=item_ids))
        .exclude(pk=exchange.pk)
        .values("id", "sender_id")
    )
    if conflicting:
        ExchangeRequest.objects.filter(
            pk__in=[row["id"] for row in conflicting]
        ).update(
            status=ExchangeStatus.REJECTED,
            updated_at=timezone.now(),
        )
        for row in conflicting:
            create_notification(
                user_id=row["sender_id"],
                notification_type=NotificationType.EXCHANGE_REJECTED,
                title="Request no longer available",
                message="An item in your pending request was reserved for another exchange.",
                related_resource_id=row["id"],
            )

    from apps.chats.services import ensure_conversation_for_exchange

    ensure_conversation_for_exchange(exchange)
    create_notification(
        user_id=exchange.sender_id,
        notification_type=NotificationType.EXCHANGE_ACCEPTED,
        title="Exchange request accepted",
        message=(
            f"Your request for '{locked_map[exchange.requested_item_id].title}' "
            "was accepted. Start chatting to coordinate!"
        ),
        related_resource_id=exchange.id,
    )
    return _reload_exchange(exchange.id)


@transaction.atomic
def reject_exchange_request(*, exchange_id: uuid.UUID, actor) -> ExchangeRequest:
    """Reject a pending request (recipient only)."""
    exchange = get_object_or_404(
        ExchangeRequest.objects.select_for_update(),
        pk=exchange_id,
    )
    if exchange.receiver_id != actor.id:
        raise PermissionDenied("Only the recipient can reject this request.")
    if exchange.status != ExchangeStatus.PENDING:
        raise ExchangeConflictError(
            f"Cannot reject a request with status {exchange.status}."
        )

    exchange.status = ExchangeStatus.REJECTED
    exchange.save(update_fields=["status", "updated_at"])
    create_notification(
        user_id=exchange.sender_id,
        notification_type=NotificationType.EXCHANGE_REJECTED,
        title="Exchange request declined",
        message="Your exchange request was declined by the owner.",
        related_resource_id=exchange.id,
    )
    return _reload_exchange(exchange.id)


@transaction.atomic
def cancel_exchange_request(*, exchange_id: uuid.UUID, actor) -> ExchangeRequest:
    """Cancel an exchange and release reserved items back to AVAILABLE."""
    meta = get_object_or_404(
        ExchangeRequest.objects.values("requested_item_id", "offered_item_id"),
        pk=exchange_id,
    )
    item_ids = [meta["requested_item_id"]]
    if meta["offered_item_id"]:
        item_ids.append(meta["offered_item_id"])
    _lock_listings(item_ids)

    exchange = get_object_or_404(
        ExchangeRequest.objects.select_for_update(),
        pk=exchange_id,
    )
    is_sender = exchange.sender_id == actor.id
    is_receiver = exchange.receiver_id == actor.id
    if not (is_sender or is_receiver):
        raise PermissionDenied("You are not a participant in this exchange.")

    if exchange.status == ExchangeStatus.PENDING:
        if not is_sender:
            raise PermissionDenied("Only the sender can cancel a pending request.")
    elif exchange.status in {ExchangeStatus.ACCEPTED, ExchangeStatus.AWAITING_CONFIRMATION}:
        Listing.objects.filter(
            pk__in=item_ids,
            status=ListingStatus.RESERVED,
        ).update(
            status=ListingStatus.AVAILABLE,
            updated_at=timezone.now(),
        )
    else:
        raise ExchangeConflictError(
            f"Cannot cancel an exchange with status {exchange.status}."
        )

    exchange.status = ExchangeStatus.CANCELLED
    exchange.save(update_fields=["status", "updated_at"])
    other_id = exchange.receiver_id if is_sender else exchange.sender_id
    create_notification(
        user_id=other_id,
        notification_type=NotificationType.EXCHANGE_CANCELLED,
        title="Exchange cancelled",
        message="An exchange request was cancelled. Reserved items were released.",
        related_resource_id=exchange.id,
    )
    return _reload_exchange(exchange.id)


@transaction.atomic
def confirm_exchange_completion(*, exchange_id: uuid.UUID, actor) -> ExchangeRequest:
    """Record a participant's completion confirmation (idempotent)."""
    meta = get_object_or_404(
        ExchangeRequest.objects.values("requested_item_id", "offered_item_id"),
        pk=exchange_id,
    )
    item_ids = [meta["requested_item_id"]]
    if meta["offered_item_id"]:
        item_ids.append(meta["offered_item_id"])
    _lock_listings(item_ids)

    exchange = get_object_or_404(
        ExchangeRequest.objects.select_for_update(),
        pk=exchange_id,
    )
    is_sender = exchange.sender_id == actor.id
    is_receiver = exchange.receiver_id == actor.id
    if not (is_sender or is_receiver):
        raise PermissionDenied("You are not a participant in this exchange.")

    if exchange.status == ExchangeStatus.COMPLETED:
        return _reload_exchange(exchange.id)

    if exchange.status == ExchangeStatus.DISPUTED:
        raise ExchangeConflictError(
            "A disputed exchange cannot be marked completed automatically."
        )

    if exchange.status not in {ExchangeStatus.ACCEPTED, ExchangeStatus.AWAITING_CONFIRMATION}:
        raise ExchangeConflictError(
            f"Cannot confirm completion when status is {exchange.status}."
        )

    now = timezone.now()
    update_fields: list[str] = ["updated_at"]

    if is_sender and exchange.sender_confirmed_at is None:
        exchange.sender_confirmed_at = now
        update_fields.append("sender_confirmed_at")
    elif is_receiver and exchange.receiver_confirmed_at is None:
        exchange.receiver_confirmed_at = now
        update_fields.append("receiver_confirmed_at")

    if exchange.sender_confirmed_at and exchange.receiver_confirmed_at:
        Listing.objects.filter(pk__in=item_ids).update(
            status=ListingStatus.COMPLETED,
            updated_at=now,
        )
        exchange.status = ExchangeStatus.COMPLETED
        exchange.completed_at = now
        update_fields.extend(["status", "completed_at"])
    else:
        exchange.status = ExchangeStatus.AWAITING_CONFIRMATION
        update_fields.append("status")

    exchange.save(update_fields=update_fields)
    if exchange.status == ExchangeStatus.COMPLETED:
        for uid in (exchange.sender_id, exchange.receiver_id):
            create_notification(
                user_id=uid,
                notification_type=NotificationType.EXCHANGE_COMPLETED,
                title="Exchange completed!",
                message="Both participants confirmed completion. Thank you for reusing with Free0!",
                related_resource_id=exchange.id,
            )
            create_notification(
                user_id=uid,
                notification_type=NotificationType.REVIEW_REMINDER,
                title="Leave a review",
                message="Share feedback about your completed exchange to help build community trust.",
                related_resource_id=exchange.id,
            )
    return _reload_exchange(exchange.id)


@transaction.atomic
def dispute_exchange_request(
    *,
    exchange_id: uuid.UUID,
    actor,
    reason: str = "",
) -> ExchangeRequest:
    """Flag an active accepted exchange as disputed (keeps items reserved)."""
    exchange = get_object_or_404(
        ExchangeRequest.objects.select_for_update(),
        pk=exchange_id,
    )
    if actor.id not in (exchange.sender_id, exchange.receiver_id):
        raise PermissionDenied("You are not a participant in this exchange.")

    if exchange.status not in {ExchangeStatus.ACCEPTED, ExchangeStatus.AWAITING_CONFIRMATION}:
        raise ExchangeConflictError(
            f"Cannot dispute an exchange with status {exchange.status}."
        )

    exchange.status = ExchangeStatus.DISPUTED
    exchange.dispute_reason = reason.strip()
    exchange.save(update_fields=["status", "dispute_reason", "updated_at"])
    other_id = exchange.receiver_id if actor.id == exchange.sender_id else exchange.sender_id
    create_notification(
        user_id=other_id,
        notification_type=NotificationType.EXCHANGE_DISPUTED,
        title="Exchange flagged as disputed",
        message="A dispute was reported on your exchange. Completion is paused for review.",
        related_resource_id=exchange.id,
    )
    return _reload_exchange(exchange.id)
