"""Django Admin configuration for User and Profile models."""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _

from .models import Profile, User


class ProfileInline(admin.StackedInline):
    """Inline editor for a user's Profile inside UserAdmin."""

    model = Profile
    can_delete = False
    extra = 0
    readonly_fields = ("id", "created_at", "updated_at")
    fields = (
        "id",
        "display_name",
        "bio",
        "avatar_url",
        "avatar_storage_id",
        "city",
        "locality",
        "latitude",
        "longitude",
        "created_at",
        "updated_at",
    )


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin interface tailored to Free0's email-based User model."""

    ordering = ("-date_joined",)
    inlines = (ProfileInline,)
    list_display = (
        "email",
        "is_active",
        "email_verified",
        "is_staff",
        "is_superuser",
        "date_joined",
    )
    list_filter = ("is_active", "email_verified", "is_staff", "is_superuser")
    search_fields = ("email", "profile__display_name", "profile__city")
    readonly_fields = ("id", "date_joined", "updated_at", "last_login")

    fieldsets = (
        (None, {"fields": ("id", "email", "password")}),
        (_("Verification"), {"fields": ("email_verified",)}),
        (
            _("Permissions"),
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (_("Important dates"), {"fields": ("last_login", "date_joined", "updated_at")}),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2", "is_staff", "is_active"),
            },
        ),
    )


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    """Standalone admin view for user profiles."""

    list_display = ("display_name", "user", "city", "locality", "updated_at")
    search_fields = ("display_name", "user__email", "city", "locality")
    list_filter = ("city",)
    readonly_fields = ("id", "created_at", "updated_at")
