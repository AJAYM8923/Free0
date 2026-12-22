"""Serializers for Listing endpoints."""
from decimal import Decimal

from rest_framework import serializers

from apps.categories.models import Category
from apps.categories.serializers import CategorySerializer

from .models import ItemCondition, Listing, ListingImage, ListingStatus, ListingType


class ListingImageSerializer(serializers.ModelSerializer):
    """Public photo representation (never exposes internal storage_id)."""

    class Meta:
        model = ListingImage
        fields = ("id", "image_url", "display_order")
        read_only_fields = fields


class ListingOwnerSerializer(serializers.Serializer):
    """Public owner summary embedded on listing responses (no email/coords)."""

    id = serializers.UUIDField(read_only=True)
    display_name = serializers.CharField(source="profile.display_name", read_only=True)
    avatar_url = serializers.URLField(source="profile.avatar_url", read_only=True)
    city = serializers.CharField(source="profile.city", read_only=True)
    locality = serializers.CharField(source="profile.locality", read_only=True)


class ListingReadSerializer(serializers.ModelSerializer):
    """Public listing representation (never exposes exact latitude/longitude)."""

    category = CategorySerializer(read_only=True)
    owner = ListingOwnerSerializer(read_only=True)
    images = ListingImageSerializer(many=True, read_only=True)

    class Meta:
        model = Listing
        fields = (
            "id",
            "owner",
            "category",
            "title",
            "description",
            "condition",
            "listing_type",
            "status",
            "city",
            "locality",
            "images",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class ListingCreateSerializer(serializers.Serializer):
    """Input serializer for creating a listing (JSON or multipart)."""

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(is_active=True)
    )
    title = serializers.CharField(min_length=3, max_length=120)
    description = serializers.CharField(min_length=10, max_length=2000)
    condition = serializers.ChoiceField(choices=ItemCondition.choices)
    listing_type = serializers.ChoiceField(choices=ListingType.choices)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    locality = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    latitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        required=False,
        allow_null=True,
    )
    longitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        required=False,
        allow_null=True,
    )

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Title must be at least 3 characters.")
        return cleaned

    def validate_description(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError("Description must be at least 10 characters.")
        return cleaned

    def validate_latitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-90") <= value <= Decimal("90")):
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-180") <= value <= Decimal("180")):
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value


class ListingUpdateSerializer(serializers.Serializer):
    """Input serializer for updating a listing via PATCH."""

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(is_active=True),
        required=False,
    )
    title = serializers.CharField(min_length=3, max_length=120, required=False)
    description = serializers.CharField(min_length=10, max_length=2000, required=False)
    condition = serializers.ChoiceField(choices=ItemCondition.choices, required=False)
    listing_type = serializers.ChoiceField(choices=ListingType.choices, required=False)
    status = serializers.ChoiceField(
        choices=[
            (ListingStatus.AVAILABLE, "Available"),
            (ListingStatus.INACTIVE, "Inactive"),
        ],
        required=False,
    )
    city = serializers.CharField(max_length=100, required=False)
    locality = serializers.CharField(max_length=100, required=False, allow_blank=True)
    latitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        required=False,
        allow_null=True,
    )
    longitude = serializers.DecimalField(
        max_digits=9,
        decimal_places=6,
        required=False,
        allow_null=True,
    )

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Title must be at least 3 characters.")
        return cleaned

    def validate_description(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError("Description must be at least 10 characters.")
        return cleaned

    def validate_city(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("City cannot be blank.")
        return cleaned

    def validate_latitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-90") <= value <= Decimal("90")):
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-180") <= value <= Decimal("180")):
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value
