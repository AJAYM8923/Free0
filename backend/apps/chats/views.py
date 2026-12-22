"""API views for conversations and messages."""
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Conversation
from .serializers import (
    ConversationSerializer,
    MessageCreateSerializer,
    MessageSerializer,
)
from .services import (
    get_messages_and_mark_read,
    send_message,
    user_conversations_queryset,
)


class ConversationListView(generics.ListAPIView):
    """List conversations for the authenticated user."""

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Conversation.objects.none()
        return user_conversations_queryset(self.request.user)

    @extend_schema(
        tags=["Chats"],
        summary="List my conversations",
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class ConversationMessagesView(APIView):
    """List (and mark read) or send messages in a conversation."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Chats"],
        summary="List messages in a conversation (marks incoming read)",
        responses={200: MessageSerializer(many=True)},
    )
    def get(self, request: Request, conversation_id) -> Response:
        messages = get_messages_and_mark_read(
            conversation_id=conversation_id,
            viewer=request.user,
        )
        return Response(MessageSerializer(messages, many=True).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Chats"],
        summary="Send a message in a conversation",
        request=MessageCreateSerializer,
        responses={201: MessageSerializer},
    )
    def post(self, request: Request, conversation_id) -> Response:
        serializer = MessageCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = send_message(
            conversation_id=conversation_id,
            sender=request.user,
            content=serializer.validated_data["content"],
        )
        return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)
