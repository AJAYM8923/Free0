"""Tests for reporting, user blocking enforcement, and anti-abuse throttling."""
import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.listings.models import Listing
from apps.moderation.models import BlockedUser, Report
from apps.users.services import issue_tokens_for_user

User = get_user_model()


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


@pytest.mark.django_db
def test_blocking_hides_listings_and_prevents_exchanges_and_messages():
    alice = User.objects.create_user(email="mod_a@example.com", password="StrongPassword!123")
    bob = User.objects.create_user(email="mod_b@example.com", password="StrongPassword!123")
    cat = Category.objects.get(slug="tools")
    item = Listing.objects.create(
        owner=alice,
        category=cat,
        title="Electric Sander",
        description="Working sander ready for giveaway.",
        condition="GOOD",
        listing_type="GIVEAWAY",
        city="Kochi",
    )

    alice_c = _auth_client(alice)
    bob_c = _auth_client(bob)

    # Cannot block self
    assert alice_c.post(reverse("users-block", kwargs={"user_id": alice.id})).status_code == 400

    # Bob requests item, Alice accepts -> conversation opens
    ex = bob_c.post(reverse("exchanges-list-create"), {"requested_item": str(item.id)}, format="json")
    assert ex.status_code == 201
    ex_id = ex.data["id"]
    acc = alice_c.post(reverse("exchanges-accept", kwargs={"exchange_id": ex_id}))
    conv_id = acc.data["conversation_id"]

    # Alice blocks Bob
    block = alice_c.post(reverse("users-block", kwargs={"user_id": bob.id}))
    assert block.status_code == 200
    assert BlockedUser.objects.filter(blocker=alice, blocked_user=bob).exists()
    assert alice_c.get(reverse("users-blocked")).data["count"] == 1
    assert "email" not in alice_c.get(reverse("users-blocked")).data["results"][0]["blocked_user"]

    # Symmetric discovery exclusion: Bob no longer sees Alice's available listings
    item2 = Listing.objects.create(
        owner=alice,
        category=cat,
        title="Cordless Drill",
        description="Spare cordless drill for swap.",
        condition="GOOD",
        listing_type="SWAP",
        city="Kochi",
    )
    bob_feed = bob_c.get(reverse("listings-list-create"))
    assert all(r["id"] != str(item2.id) for r in bob_feed.data["results"])

    # Bob cannot send new exchange request or message to Alice
    assert (
        bob_c.post(
            reverse("exchanges-list-create"),
            {"requested_item": str(item2.id)},
            format="json",
        ).status_code
        == 403
    )
    assert (
        bob_c.post(
            reverse("conversations-messages", kwargs={"conversation_id": conv_id}),
            {"content": "Hey are you there?"},
            format="json",
        ).status_code
        == 403
    )

    # Alice unblocks Bob -> listings visible again
    assert alice_c.delete(reverse("users-block", kwargs={"user_id": bob.id})).status_code == 200
    assert alice_c.get(reverse("users-blocked")).data["count"] == 0
    bob_feed_after = bob_c.get(reverse("listings-list-create"))
    assert any(r["id"] == str(item2.id) for r in bob_feed_after.data["results"])


@pytest.mark.django_db
def test_reports_validation_and_rate_limiting(monkeypatch):
    from common.throttles import ModerationReportThrottle

    alice = User.objects.create_user(email="rep_a@example.com", password="StrongPassword!123")
    bob = User.objects.create_user(email="rep_b@example.com", password="StrongPassword!123")
    cat = Category.objects.get(slug="others")
    listing = Listing.objects.create(
        owner=bob,
        category=cat,
        title="Suspicious Item",
        description="Testing prohibited item report flow.",
        condition="FAIR",
        listing_type="GIVEAWAY",
        city="Kochi",
    )
    alice_c = _auth_client(alice)
    bob_c = _auth_client(bob)
    url = reverse("reports-create")

    # Requires target
    assert alice_c.post(url, {"reason": "SPAM"}, format="json").status_code == 400

    # Cannot report self or own listing
    assert (
        bob_c.post(url, {"reported_user": str(bob.id), "reason": "SPAM"}, format="json").status_code
        == 400
    )
    assert (
        bob_c.post(url, {"reported_listing": str(listing.id), "reason": "SPAM"}, format="json").status_code
        == 400
    )

    # Rate limit reports (reset cache after validation checks above)
    cache.clear()
    monkeypatch.setattr(ModerationReportThrottle, "THROTTLE_RATES", {"moderation_report": "1/hour"})
    ok = alice_c.post(
        url,
        {
            "reported_listing": str(listing.id),
            "reason": "PROHIBITED_ITEM",
            "description": "Looks prohibited.",
        },
        format="json",
    )
    assert ok.status_code == 201
    assert Report.objects.count() == 1

    throttled = alice_c.post(
        url,
        {"reported_user": str(bob.id), "reason": "SPAM"},
        format="json",
    )
    assert throttled.status_code == 429
