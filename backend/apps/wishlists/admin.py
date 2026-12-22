from django.contrib import admin

from .models import WishList


@admin.register(WishList)
class WishListAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "category", "is_active", "created_at")
    list_filter = ("is_active", "category")
    search_fields = ("title", "description", "user__email")
