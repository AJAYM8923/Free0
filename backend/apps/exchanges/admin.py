"""Django Admin configuration for ExchangeRequest."""
from django.contrib import admin

from .models import ExchangeRequest


@admin.register(ExchangeRequest)
class ExchangeRequestAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "request_type",
        "status",
        "sender",
        "receiver",
        "requested_item",
        "offered_item",
        "created_at",
    )
    list_filter = ("status", "request_type")
    search_fields = ("sender__email", "receiver__email", "requested_item__title")
    readonly_fields = (
        "id",
        "sender_confirmed_at",
        "receiver_confirmed_at",
        "accepted_at",
        "completed_at",
        "created_at",
        "updated_at",
    )
