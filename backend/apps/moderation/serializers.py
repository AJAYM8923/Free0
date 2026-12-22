"""Serializers for reports and blocked users."""
from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.listings.models import Listing
from apps.listings.serializers import ListingOwnerSerializer

from .models import BlockedUser, Report, ReportReason

User = get_user_model()


class BlockedUserSerializer(serializers.ModelSerializer):
    blocked_user = ListingOwnerSerializer(read_only=True)

    class Meta:
        model = BlockedUser
        fields = ("id", "blocked_user", "created_at")
        read_only_fields = fields


class ReportCreateSerializer(serializers.Serializer):
    reported_user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        required=False,
        allow_null=True,
        default=None,
    )
    reported_listing = serializers.PrimaryKeyRelatedField(
        queryset=Listing.objects.all(),
        required=False,
        allow_null=True,
        default=None,
    )
    reason = serializers.ChoiceField(choices=ReportReason.choices)
    description = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
        max_length=1000,
    )


class ReportReadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = (
            "id",
            "reported_user",
            "reported_listing",
            "reason",
            "description",
            "status",
            "created_at",
        )
        read_only_fields = fields
