"""Tests for exchange chats, read tracking, permissions, and in-app notifications."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.listings.models import Listing
from apps.notifications.models import Notification, NotificationType
from apps.users.services import issue_tokens_for_user

User = get_user_model()


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


@pytest.mark.django_db
def test_accept_creates_conversation_notifications_and_messaging_flow():
    owner = User.objects.create_user(email="chat_owner@example.com", password="StrongPassword!123")
    owner.profile.display_name = "Anand"
    owner.profile.save()

    sender = User.objects.create_user(email="chat_sender@example.com", password="StrongPassword!123")
    sender.profile.display_name = "Neha"
    sender.profile.save()

    outsider = User.objects.create_user(email="outsider@example.com", password="StrongPassword!123")

    category = Category.objects.get(slug="books")
    listing = Listing.objects.create(
        owner=owner,
        category=category,
        title="Free Novels",
        description="Bundle of paperback fiction books for pickup.",
        condition="GOOD",
        listing_type="GIVEAWAY",
        city="Kochi",
    )

    owner_c = _auth_client(owner)
    sender_c = _auth_client(sender)
    outsider_c = _auth_client(outsider)

    # Create request -> owner notified
    req = sender_c.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(listing.id)},
        format="json",
    )
    assert req.status_code == 201
    ex_id = req.data["id"]
    assert req.data["conversation_id"] is None
    assert Notification.objects.filter(
        user=owner,
        notification_type=NotificationType.EXCHANGE_REQUESTED,
    ).exists()

    # Accept -> conversation created & sender notified
    acc = owner_c.post(reverse("exchanges-accept", kwargs={"exchange_id": ex_id}))
    assert acc.status_code == 200
    conv_id = acc.data["conversation_id"]
    assert conv_id is not None
    assert Notification.objects.filter(
        user=sender,
        notification_type=NotificationType.EXCHANGE_ACCEPTED,
    ).exists()

    # Outsider cannot read or send messages
    msgs_url = reverse("conversations-messages", kwargs={"conversation_id": conv_id})
    assert outsider_c.get(msgs_url).status_code == 403
    assert outsider_c.post(msgs_url, {"content": "Hi"}, format="json").status_code == 403
    assert outsider_c.get(reverse("conversations-list")).data["count"] == 0

    # Sender sends message -> owner gets unread count & notification
    sent_msg = sender_c.post(msgs_url, {"content": "Hi Anand, can I pick up at 5 PM?"}, format="json")
    assert sent_msg.status_code == 201
    assert Notification.objects.filter(
        user=owner,
        notification_type=NotificationType.NEW_MESSAGE,
    ).exists()

    owner_convs = owner_c.get(reverse("conversations-list"))
    assert owner_convs.status_code == 200
    assert owner_convs.data["count"] == 1
    assert owner_convs.data["results"][0]["unread_count"] == 1
    assert "5 PM" in owner_convs.data["results"][0]["last_message_content"]

    # Owner reads messages -> incoming message marked read & unread_count becomes 0
    read_msgs = owner_c.get(msgs_url)
    assert read_msgs.status_code == 200
    assert len(read_msgs.data) == 1
    assert read_msgs.data[0]["read_at"] is not None

    owner_convs_after = owner_c.get(reverse("conversations-list"))
    assert owner_convs_after.data["results"][0]["unread_count"] == 0

    # Notifications unread count, mark single read, mark all read, ownership check
    unread = owner_c.get(reverse("notifications-unread-count"))
    assert unread.status_code == 200
    assert unread.data["unread_count"] == 2

    first_notif_id = owner_c.get(reverse("notifications-list")).data["results"][0]["id"]
    # Outsider cannot mark owner's notification read
    assert outsider_c.post(reverse("notifications-read", kwargs={"notification_id": first_notif_id})).status_code == 404

    assert owner_c.post(reverse("notifications-read", kwargs={"notification_id": first_notif_id})).status_code == 200
    assert owner_c.get(reverse("notifications-unread-count")).data["unread_count"] == 1

    assert owner_c.post(reverse("notifications-read-all")).data["unread_count"] == 0
