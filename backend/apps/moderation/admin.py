"""Django Admin moderation dashboard for reports and blocks."""
from django.contrib import admin
from django.utils import timezone

from apps.listings.models import ListingStatus
from apps.users.services import blacklist_all_user_tokens

from .models import BlockedUser, Report, ReportStatus


@admin.action(description="Mark selected reports as resolved")
def mark_resolved(modeladmin, request, queryset):
    queryset.update(status=ReportStatus.RESOLVED, resolved_at=timezone.now())


@admin.action(description="Dismiss selected reports")
def mark_dismissed(modeladmin, request, queryset):
    queryset.update(status=ReportStatus.DISMISSED, resolved_at=timezone.now())


@admin.action(description="Hide (remove) reported listings")
def hide_reported_listings(modeladmin, request, queryset):
    for report in queryset.select_related("reported_listing"):
        if report.reported_listing and report.reported_listing.status != ListingStatus.REMOVED:
            report.reported_listing.status = ListingStatus.REMOVED
            report.reported_listing.save(update_fields=["status", "updated_at"])
    queryset.update(status=ReportStatus.RESOLVED, resolved_at=timezone.now())


@admin.action(description="Suspend reported users and revoke tokens")
def suspend_reported_users(modeladmin, request, queryset):
    for report in queryset.select_related("reported_user"):
        user = report.reported_user
        if user and not user.is_superuser:
            blacklist_all_user_tokens(user)
            user.is_active = False
            user.save(update_fields=["is_active", "updated_at"])
    queryset.update(status=ReportStatus.RESOLVED, resolved_at=timezone.now())


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "reason",
        "status",
        "reporter",
        "reported_user",
        "reported_listing",
        "created_at",
    )
    list_filter = ("status", "reason")
    search_fields = ("description", "reporter__email", "reported_user__email")
    readonly_fields = ("id", "created_at")
    actions = (
        mark_resolved,
        mark_dismissed,
        hide_reported_listings,
        suspend_reported_users,
    )


@admin.register(BlockedUser)
class BlockedUserAdmin(admin.ModelAdmin):
    list_display = ("blocker", "blocked_user", "created_at")
    search_fields = ("blocker__email", "blocked_user__email")
    readonly_fields = ("id", "created_at")
