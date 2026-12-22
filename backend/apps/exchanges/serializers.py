"""Serializers for ExchangeRequest endpoints."""
from rest_framework import serializers

from apps.listings.serializers import ListingOwnerSerializer, ListingReadSerializer

from .models import ExchangeRequest


class ExchangeReadSerializer(serializers.ModelSerializer):
    """Participant-facing exchange representation."""

    sender = ListingOwnerSerializer(read_only=True)
    receiver = ListingOwnerSerializer(read_only=True)
    requested_item = ListingReadSerializer(read_only=True)
    offered_item = ListingReadSerializer(read_only=True, allow_null=True)
    conversation_id = serializers.SerializerMethodField()

    class Meta:
        model = ExchangeRequest
        fields = (
            "id",
            "sender",
            "receiver",
            "requested_item",
            "offered_item",
            "request_type",
            "status",
            "message",
            "dispute_reason",
            "conversation_id",
            "sender_confirmed_at",
            "receiver_confirmed_at",
            "accepted_at",
            "completed_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_conversation_id(self, obj: ExchangeRequest) -> str | None:
        conversation = getattr(obj, "conversation", None)
        return str(conversation.id) if conversation is not None else None


class ExchangeCreateSerializer(serializers.Serializer):
    """Input serializer for creating a swap or giveaway request."""

    requested_item = serializers.UUIDField()
    offered_item = serializers.UUIDField(required=False, allow_null=True, default=None)
    message = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
        max_length=1000,
    )


class ExchangeDisputeSerializer(serializers.Serializer):
    """Optional reason when flagging an exchange as disputed."""

    reason = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
        max_length=1000,
    )
