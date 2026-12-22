"""Django Admin configuration for Listing and ListingImage."""
from django.contrib import admin

from .models import Listing, ListingImage


class ListingImageInline(admin.TabularInline):
    model = ListingImage
    extra = 0
    readonly_fields = ("id", "image_url", "storage_id", "display_order", "created_at")


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    inlines = (ListingImageInline,)
    list_display = (
        "title",
        "owner",
        "category",
        "listing_type",
        "condition",
        "status",
        "city",
        "created_at",
    )
    list_filter = ("status", "listing_type", "condition", "category", "city")
    search_fields = ("title", "description", "owner__email", "city", "locality")
    readonly_fields = ("id", "created_at", "updated_at")
