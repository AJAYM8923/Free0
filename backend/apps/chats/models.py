"""Conversation and Message models linked to exchanges."""
import uuid

from django.conf import settings
from django.db import models


class Conversation(models.Model):
    """Private chat thread scoped to a single ExchangeRequest."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exchange_request = models.OneToOneField(
        "exchanges.ExchangeRequest",
        on_delete=models.CASCADE,
        related_name="conversation",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "chats_conversation"
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"Conversation for exchange {self.exchange_request_id}"


class Message(models.Model):
    """Text message inside an exchange Conversation."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="sent_messages",
    )
    content = models.TextField(max_length=2000)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chats_message"
        ordering = ["created_at"]
        indexes = [
            models.Index(
                fields=["conversation", "created_at"],
                name="chat_msg_conv_created_idx",
            ),
            models.Index(
                fields=["conversation", "read_at"],
                name="chat_msg_conv_read_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Message {self.id} in {self.conversation_id}"
