"""Serializers for WishList endpoints."""
from rest_framework import serializers

from apps.categories.models import Category
from apps.categories.serializers import CategorySerializer
from apps.listings.serializers import ListingOwnerSerializer

from .models import WishList


class WishListReadSerializer(serializers.ModelSerializer):
    user = ListingOwnerSerializer(read_only=True)
    category = CategorySerializer(read_only=True)

    class Meta:
        model = WishList
        fields = (
            "id",
            "user",
            "category",
            "title",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class WishListWriteSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(is_active=True)
    )

    class Meta:
        model = WishList
        fields = ("category", "title", "description", "is_active")

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Title must be at least 3 characters.")
        return cleaned

    def validate_description(self, value: str) -> str:
        return value.strip()
