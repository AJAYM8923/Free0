"""Chat routes mounted at /api/v1/conversations/."""
from django.urls import path

from .views import ConversationListView, ConversationMessagesView

urlpatterns = [
    path("", ConversationListView.as_view(), name="conversations-list"),
    path(
        "<uuid:conversation_id>/messages/",
        ConversationMessagesView.as_view(),
        name="conversations-messages",
    ),
]
