from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("exchange_request", "reviewer", "reviewed_user", "rating", "created_at")
    list_filter = ("rating",)
    search_fields = ("comment", "reviewer__email", "reviewed_user__email")
    readonly_fields = ("id", "created_at")
