"""Business logic services for exchange conversations and messaging."""
import uuid

from django.db import transaction
from django.db.models import Count, OuterRef, Q, Subquery
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from apps.exchanges.models import ExchangeRequest, ExchangeStatus
from apps.moderation.services import is_blocked_between
from apps.notifications.models import NotificationType
from apps.notifications.services import create_notification

from .models import Conversation, Message

MESSAGING_ALLOWED_STATUSES = {
    ExchangeStatus.ACCEPTED,
    ExchangeStatus.AWAITING_CONFIRMATION,
    ExchangeStatus.COMPLETED,
    ExchangeStatus.DISPUTED,
}


class MessagingConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "Messaging is not available for this exchange status."
    default_code = "messaging_unavailable"


def ensure_conversation_for_exchange(exchange: ExchangeRequest) -> Conversation:
    """Idempotently create the Conversation thread for an accepted exchange."""
    conversation, _ = Conversation.objects.get_or_create(exchange_request=exchange)
    return conversation


def user_conversations_queryset(user):
    """Return caller's conversations annotated with last message and unread count."""
    latest_msg = Message.objects.filter(conversation=OuterRef("pk")).order_by("-created_at")
    return (
        Conversation.objects.filter(
            Q(exchange_request__sender=user) | Q(exchange_request__receiver=user)
        )
        .select_related(
            "exchange_request__sender__profile",
            "exchange_request__receiver__profile",
            "exchange_request__requested_item",
        )
        .prefetch_related("exchange_request__requested_item__images")
        .annotate(
            last_message_content=Subquery(latest_msg.values("content")[:1]),
            last_message_at=Subquery(latest_msg.values("created_at")[:1]),
            last_message_sender_id=Subquery(latest_msg.values("sender_id")[:1]),
            unread_count=Count(
                "messages",
                filter=Q(messages__read_at__isnull=True) & ~Q(messages__sender=user),
            ),
        )
        .order_by("-updated_at")
    )


def _get_participant_conversation(conversation_id: uuid.UUID, user) -> Conversation:
    conversation = get_object_or_404(
        Conversation.objects.select_related(
            "exchange_request__sender__profile",
            "exchange_request__receiver__profile",
            "exchange_request__requested_item",
        ),
        pk=conversation_id,
    )
    exchange = conversation.exchange_request
    if user.id not in (exchange.sender_id, exchange.receiver_id):
        raise PermissionDenied("You are not a participant in this conversation.")
    return conversation


@transaction.atomic
def get_messages_and_mark_read(*, conversation_id: uuid.UUID, viewer):
    """Fetch messages for a participant and mark the other user's messages read."""
    conversation = _get_participant_conversation(conversation_id, viewer)
    conversation.messages.filter(read_at__isnull=True).exclude(sender=viewer).update(
        read_at=timezone.now()
    )
    return conversation.messages.select_related("sender__profile").order_by("created_at")


@transaction.atomic
def send_message(*, conversation_id: uuid.UUID, sender, content: str) -> Message:
    """Create a text message inside an exchange conversation and notify recipient."""
    conversation = _get_participant_conversation(conversation_id, sender)
    exchange = conversation.exchange_request

    if is_blocked_between(exchange.sender_id, exchange.receiver_id):
        raise PermissionDenied("Messaging is blocked between these users.")

    if exchange.status not in MESSAGING_ALLOWED_STATUSES:
        raise MessagingConflictError(
            f"Cannot send messages when exchange status is {exchange.status}."
        )

    cleaned = content.strip()
    if not cleaned:
        raise ValidationError({"content": "Message cannot be blank."})

    message = Message.objects.create(
        conversation=conversation,
        sender=sender,
        content=cleaned,
    )
    conversation.updated_at = timezone.now()
    conversation.save(update_fields=["updated_at"])

    recipient_id = (
        exchange.receiver_id if sender.id == exchange.sender_id else exchange.sender_id
    )
    sender_name = getattr(getattr(sender, "profile", None), "display_name", "") or "A neighbor"
    preview = cleaned[:90] + ("…" if len(cleaned) > 90 else "")
    create_notification(
        user_id=recipient_id,
        notification_type=NotificationType.NEW_MESSAGE,
        title=f"Message from {sender_name}",
        message=preview,
        related_resource_id=conversation.id,
    )

    return Message.objects.select_related("sender__profile").get(pk=message.pk)
