"""In-app Notification model."""
import uuid

from django.conf import settings
from django.db import models


class NotificationType(models.TextChoices):
    EXCHANGE_REQUESTED = "EXCHANGE_REQUESTED", "Exchange Requested"
    EXCHANGE_ACCEPTED = "EXCHANGE_ACCEPTED", "Exchange Accepted"
    EXCHANGE_REJECTED = "EXCHANGE_REJECTED", "Exchange Rejected"
    EXCHANGE_CANCELLED = "EXCHANGE_CANCELLED", "Exchange Cancelled"
    EXCHANGE_COMPLETED = "EXCHANGE_COMPLETED", "Exchange Completed"
    EXCHANGE_DISPUTED = "EXCHANGE_DISPUTED", "Exchange Disputed"
    NEW_MESSAGE = "NEW_MESSAGE", "New Message"
    REVIEW_REMINDER = "REVIEW_REMINDER", "Review Reminder"


class Notification(models.Model):
    """Database-backed in-app notification for a Free0 user."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=32,
        choices=NotificationType.choices,
        db_index=True,
    )
    title = models.CharField(max_length=120)
    message = models.TextField(max_length=500)
    related_resource_id = models.UUIDField(null=True, blank=True, db_index=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notifications_notification"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["user", "is_read", "-created_at"],
                name="notif_user_read_created_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.notification_type} -> {self.user_id}"
