"""Serializers for conversation and message endpoints."""
from rest_framework import serializers

from apps.listings.serializers import ListingOwnerSerializer

from .models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    sender = ListingOwnerSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ("id", "conversation", "sender", "content", "read_at", "created_at")
        read_only_fields = fields


class MessageCreateSerializer(serializers.Serializer):
    content = serializers.CharField(max_length=2000)

    def validate_content(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Message cannot be blank.")
        return cleaned


class ConversationSerializer(serializers.ModelSerializer):
    exchange_id = serializers.UUIDField(source="exchange_request_id", read_only=True)
    exchange_status = serializers.CharField(source="exchange_request.status", read_only=True)
    item_title = serializers.CharField(
        source="exchange_request.requested_item.title",
        read_only=True,
    )
    item_thumbnail_url = serializers.SerializerMethodField()
    other_user = serializers.SerializerMethodField()
    last_message_content = serializers.CharField(read_only=True, allow_null=True)
    last_message_at = serializers.DateTimeField(read_only=True, allow_null=True)
    unread_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Conversation
        fields = (
            "id",
            "exchange_id",
            "exchange_status",
            "item_title",
            "item_thumbnail_url",
            "other_user",
            "last_message_content",
            "last_message_at",
            "unread_count",
            "updated_at",
        )
        read_only_fields = fields

    def get_item_thumbnail_url(self, obj: Conversation) -> str | None:
        images = list(obj.exchange_request.requested_item.images.all())
        return images[0].image_url if images else None

    def get_other_user(self, obj: Conversation) -> dict:
        request = self.context.get("request")
        exchange = obj.exchange_request
        other = (
            exchange.receiver
            if request and request.user.id == exchange.sender_id
            else exchange.sender
        )
        return ListingOwnerSerializer(other).data
