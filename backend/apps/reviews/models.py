"""Review model for post-exchange ratings and feedback."""
import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class Review(models.Model):
    """One participant's rating/review of the other after a completed exchange."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exchange_request = models.ForeignKey(
        "exchanges.ExchangeRequest",
        on_delete=models.PROTECT,
        related_name="reviews",
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="reviews_given",
    )
    reviewed_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="reviews_received",
    )
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(max_length=1000, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "reviews_review"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["exchange_request", "reviewer"],
                name="review_unique_per_exchange_reviewer",
            ),
            models.CheckConstraint(
                condition=Q(rating__gte=1) & Q(rating__lte=5),
                name="review_valid_rating",
            ),
            models.CheckConstraint(
                condition=~Q(reviewer=F("reviewed_user")),
                name="review_no_self_review",
            ),
        ]

    def __str__(self) -> str:
        return f"Review {self.rating}/5 for {self.reviewed_user_id}"
