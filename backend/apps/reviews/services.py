"""Business logic services for post-exchange reviews."""
import uuid

from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import APIException, PermissionDenied

from apps.exchanges.models import ExchangeRequest, ExchangeStatus

from .models import Review


class ReviewConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "A review cannot be submitted for this exchange."
    default_code = "review_conflict"


@transaction.atomic
def create_review(
    *,
    reviewer,
    exchange_request_id: uuid.UUID,
    rating: int,
    comment: str = "",
) -> Review:
    """Create one review per participant for a COMPLETED exchange."""
    exchange = get_object_or_404(ExchangeRequest, pk=exchange_request_id)
    if reviewer.id not in (exchange.sender_id, exchange.receiver_id):
        raise PermissionDenied("Only participants can review this exchange.")

    if exchange.status != ExchangeStatus.COMPLETED:
        raise ReviewConflictError(
            "Reviews are only allowed after an exchange is completed."
        )

    reviewed_user_id = (
        exchange.receiver_id if reviewer.id == exchange.sender_id else exchange.sender_id
    )

    if Review.objects.filter(exchange_request=exchange, reviewer=reviewer).exists():
        raise ReviewConflictError("You have already reviewed this exchange.")

    try:
        review = Review.objects.create(
            exchange_request=exchange,
            reviewer=reviewer,
            reviewed_user_id=reviewed_user_id,
            rating=rating,
            comment=comment.strip(),
        )
    except IntegrityError as exc:
        raise ReviewConflictError("You have already reviewed this exchange.") from exc

    return Review.objects.select_related("reviewer__profile", "reviewed_user__profile").get(
        pk=review.pk
    )
