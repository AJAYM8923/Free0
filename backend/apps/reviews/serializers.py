"""Serializers for Review endpoints."""
from rest_framework import serializers

from apps.listings.serializers import ListingOwnerSerializer

from .models import Review


class ReviewReadSerializer(serializers.ModelSerializer):
    reviewer = ListingOwnerSerializer(read_only=True)
    reviewed_user_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Review
        fields = (
            "id",
            "exchange_request",
            "reviewer",
            "reviewed_user_id",
            "rating",
            "comment",
            "created_at",
        )
        read_only_fields = fields


class ReviewCreateSerializer(serializers.Serializer):
    exchange_request = serializers.UUIDField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
        max_length=1000,
    )
