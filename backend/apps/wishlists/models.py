"""WishList model for community wanted-item posts."""
import uuid

from django.conf import settings
from django.db import models


class WishList(models.Model):
    """Wanted-item request created by a community member."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlists",
    )
    category = models.ForeignKey(
        "categories.Category",
        on_delete=models.PROTECT,
        related_name="wishlists",
    )
    title = models.CharField(max_length=120)
    description = models.TextField(max_length=1000, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "wishlists_wishlist"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["is_active", "category", "-created_at"],
                name="wishlist_active_cat_idx",
            ),
        ]

    def __str__(self) -> str:
        return self.title
