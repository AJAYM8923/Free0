"""Listing and ListingImage models for Free0."""
import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q


class ItemCondition(models.TextChoices):
    BRAND_NEW = "BRAND_NEW", "Brand New"
    LIKE_NEW = "LIKE_NEW", "Like New"
    GOOD = "GOOD", "Good"
    FAIR = "FAIR", "Fair"
    POOR = "POOR", "Poor"


class ListingType(models.TextChoices):
    SWAP = "SWAP", "Swap"
    GIVEAWAY = "GIVEAWAY", "Giveaway"


class ListingStatus(models.TextChoices):
    AVAILABLE = "AVAILABLE", "Available"
    RESERVED = "RESERVED", "Reserved"
    COMPLETED = "COMPLETED", "Completed"
    INACTIVE = "INACTIVE", "Inactive"
    REMOVED = "REMOVED", "Removed"


class Listing(models.Model):
    """Community item listing for swap or free giveaway."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="listings",
    )
    category = models.ForeignKey(
        "categories.Category",
        on_delete=models.PROTECT,
        related_name="listings",
    )
    title = models.CharField(max_length=120, db_index=True)
    description = models.TextField(max_length=2000)
    condition = models.CharField(
        max_length=20,
        choices=ItemCondition.choices,
        db_index=True,
    )
    listing_type = models.CharField(
        max_length=20,
        choices=ListingType.choices,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=ListingStatus.choices,
        default=ListingStatus.AVAILABLE,
        db_index=True,
    )
    city = models.CharField(max_length=100, db_index=True)
    locality = models.CharField(max_length=100, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "listings_listing"
        ordering = ["-created_at"]
        verbose_name = "listing"
        verbose_name_plural = "listings"
        indexes = [
            models.Index(fields=["status", "-created_at"], name="listing_status_created_idx"),
            models.Index(fields=["category", "status"], name="listing_cat_status_idx"),
            models.Index(fields=["listing_type", "status"], name="listing_type_status_idx"),
            models.Index(fields=["owner", "status"], name="listing_owner_status_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(latitude__isnull=True)
                | (Q(latitude__gte=-90) & Q(latitude__lte=90)),
                name="listings_listing_valid_latitude",
            ),
            models.CheckConstraint(
                condition=Q(longitude__isnull=True)
                | (Q(longitude__gte=-180) & Q(longitude__lte=180)),
                name="listings_listing_valid_longitude",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.title} ({self.listing_type})"


class ListingImage(models.Model):
    """Metadata and storage URL for a listing photo (no binary blobs in DB)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    listing = models.ForeignKey(
        Listing,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image_url = models.URLField(max_length=500)
    storage_id = models.CharField(max_length=255, blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "listings_listing_image"
        ordering = ["display_order", "created_at"]
        verbose_name = "listing image"
        verbose_name_plural = "listing images"

    def __str__(self) -> str:
        return f"Image {self.display_order} for {self.listing_id}"
