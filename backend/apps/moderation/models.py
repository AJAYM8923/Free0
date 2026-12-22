"""Safety and moderation models: Report and BlockedUser."""
import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class ReportReason(models.TextChoices):
    PROHIBITED_ITEM = "PROHIBITED_ITEM", "Prohibited Item"
    SCAM_OR_FRAUD = "SCAM_OR_FRAUD", "Scam or Fraud"
    HARASSMENT = "HARASSMENT", "Harassment"
    SPAM = "SPAM", "Spam or Abuse"
    MISLEADING_LISTING = "MISLEADING_LISTING", "Misleading Listing"
    OTHER = "OTHER", "Other"


class ReportStatus(models.TextChoices):
    OPEN = "OPEN", "Open"
    UNDER_REVIEW = "UNDER_REVIEW", "Under Review"
    RESOLVED = "RESOLVED", "Resolved"
    DISMISSED = "DISMISSED", "Dismissed"


class Report(models.Model):
    """User-submitted report against a listing or user account."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="reports_filed",
    )
    reported_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports_received",
    )
    reported_listing = models.ForeignKey(
        "listings.Listing",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports",
    )
    reason = models.CharField(
        max_length=32,
        choices=ReportReason.choices,
        db_index=True,
    )
    description = models.TextField(max_length=1000, blank=True)
    status = models.CharField(
        max_length=20,
        choices=ReportStatus.choices,
        default=ReportStatus.OPEN,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "moderation_report"
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(reported_user__isnull=False)
                | Q(reported_listing__isnull=False),
                name="report_requires_target",
            ),
        ]

    def __str__(self) -> str:
        return f"Report {self.reason} ({self.status})"


class BlockedUser(models.Model):
    """Represents one user blocking another from interactions."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    blocker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="blocking",
    )
    blocked_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="blocked_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "moderation_blocked_user"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["blocker", "blocked_user"],
                name="unique_blocker_blocked",
            ),
            models.CheckConstraint(
                condition=~Q(blocker=F("blocked_user")),
                name="blocked_no_self_block",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.blocker_id} blocked {self.blocked_user_id}"
