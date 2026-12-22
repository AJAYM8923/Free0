"""ExchangeRequest model and database-level integrity constraints."""
import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q

from apps.listings.models import ListingType


class ExchangeStatus(models.TextChoices):
    PENDING = "PENDING", "Pending"
    ACCEPTED = "ACCEPTED", "Accepted"
    REJECTED = "REJECTED", "Rejected"
    CANCELLED = "CANCELLED", "Cancelled"
    AWAITING_CONFIRMATION = "AWAITING_CONFIRMATION", "Awaiting Confirmation"
    COMPLETED = "COMPLETED", "Completed"
    DISPUTED = "DISPUTED", "Disputed"


ACTIVE_EXCHANGE_STATUSES = (
    ExchangeStatus.PENDING,
    ExchangeStatus.ACCEPTED,
    ExchangeStatus.AWAITING_CONFIRMATION,
)


class ExchangeRequest(models.Model):
    """Tracks swap and giveaway exchange requests and completion confirmations."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="sent_exchanges",
    )
    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="received_exchanges",
    )
    offered_item = models.ForeignKey(
        "listings.Listing",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="offered_in_exchanges",
    )
    requested_item = models.ForeignKey(
        "listings.Listing",
        on_delete=models.PROTECT,
        related_name="requested_in_exchanges",
    )
    request_type = models.CharField(
        max_length=20,
        choices=ListingType.choices,
        db_index=True,
    )
    status = models.CharField(
        max_length=30,
        choices=ExchangeStatus.choices,
        default=ExchangeStatus.PENDING,
        db_index=True,
    )
    message = models.TextField(max_length=1000, blank=True)
    dispute_reason = models.TextField(max_length=1000, blank=True)
    sender_confirmed_at = models.DateTimeField(null=True, blank=True)
    receiver_confirmed_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "exchanges_exchange_request"
        ordering = ["-created_at"]
        verbose_name = "exchange request"
        verbose_name_plural = "exchange requests"
        indexes = [
            models.Index(fields=["sender", "status"], name="exchange_sender_status_idx"),
            models.Index(fields=["receiver", "status"], name="exchange_receiver_status_idx"),
            models.Index(fields=["requested_item", "status"], name="exchange_req_item_status_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(sender=F("receiver")),
                name="exchange_no_self_request",
            ),
            models.CheckConstraint(
                condition=(
                    (Q(request_type=ListingType.SWAP) & Q(offered_item__isnull=False))
                    | (Q(request_type=ListingType.GIVEAWAY) & Q(offered_item__isnull=True))
                ),
                name="exchange_offered_matches_type",
            ),
            models.CheckConstraint(
                condition=Q(offered_item__isnull=True) | ~Q(offered_item=F("requested_item")),
                name="exchange_no_same_item_swap",
            ),
            models.UniqueConstraint(
                fields=["sender", "requested_item"],
                condition=Q(status__in=ACTIVE_EXCHANGE_STATUSES),
                name="exchange_unique_active_request",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.request_type} {self.id} ({self.status})"
