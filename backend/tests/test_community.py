"""Tests for wish lists and post-exchange ratings/reviews."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.exchanges.models import ExchangeRequest, ExchangeStatus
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
def test_wishlist_crud_ownership_and_privacy():
    alice = User.objects.create_user(email="wish_a@example.com", password="StrongPassword!123")
    bob = User.objects.create_user(email="wish_b@example.com", password="StrongPassword!123")
    cat = Category.objects.get(slug="electronics")

    alice_c = _auth_client(alice)
    bob_c = _auth_client(bob)

    created = alice_c.post(
        reverse("wishlists-list-create"),
        {
            "category": str(cat.id),
            "title": "Used Kindle Reader",
            "description": "Looking for any working e-reader for reading novels.",
        },
        format="json",
    )
    assert created.status_code == 201
    wish_id = created.data["id"]
    assert "email" not in created.data["user"]

    # Public list shows active wishes
    public = APIClient().get(reverse("wishlists-list-create"), {"search": "kindle"})
    assert public.status_code == 200
    assert public.data["count"] == 1

    # Bob cannot modify or delete Alice's wish
    detail_url = reverse("wishlists-detail", kwargs={"wishlist_id": wish_id})
    assert bob_c.patch(detail_url, {"title": "Hijacked"}, format="json").status_code == 403
    assert bob_c.delete(detail_url).status_code == 403

    # Alice pauses -> hidden from public, visible under ?mine=true
    assert alice_c.patch(detail_url, {"is_active": False}, format="json").status_code == 200
    assert APIClient().get(reverse("wishlists-list-create")).data["count"] == 0
    assert alice_c.get(reverse("wishlists-list-create"), {"mine": "true"}).data["count"] == 1

    # Alice deletes
    assert alice_c.delete(detail_url).status_code == 200
    assert alice_c.get(reverse("wishlists-list-create"), {"mine": "true"}).data["count"] == 0


@pytest.mark.django_db
def test_reviews_workflow_constraints_and_average_rating():
    alice = User.objects.create_user(email="rev_a@example.com", password="StrongPassword!123")
    bob = User.objects.create_user(email="rev_b@example.com", password="StrongPassword!123")
    eve = User.objects.create_user(email="rev_e@example.com", password="StrongPassword!123")
    cat = Category.objects.get(slug="books")
    item = Listing.objects.create(
        owner=alice,
        category=cat,
        title="Calculus Book",
        description="Good condition engineering textbook.",
        condition="GOOD",
        listing_type="GIVEAWAY",
        city="Kochi",
    )

    alice_c = _auth_client(alice)
    bob_c = _auth_client(bob)
    eve_c = _auth_client(eve)

    # Create & accept exchange (not yet completed)
    ex = bob_c.post(reverse("exchanges-list-create"), {"requested_item": str(item.id)}, format="json")
    ex_id = ex.data["id"]
    assert alice_c.post(reverse("exchanges-accept", kwargs={"exchange_id": ex_id})).status_code == 200

    # Cannot review before COMPLETED
    early = bob_c.post(
        reverse("reviews-create"),
        {"exchange_request": ex_id, "rating": 5, "comment": "Too early"},
        format="json",
    )
    assert early.status_code == 409

    # Complete both sides -> REVIEW_REMINDER notifications created
    assert alice_c.post(reverse("exchanges-complete", kwargs={"exchange_id": ex_id})).status_code == 200
    assert bob_c.post(reverse("exchanges-complete", kwargs={"exchange_id": ex_id})).status_code == 200
    assert Notification.objects.filter(
        user=alice,
        notification_type=NotificationType.REVIEW_REMINDER,
    ).exists()

    # Outsider cannot review
    assert (
        eve_c.post(
            reverse("reviews-create"),
            {"exchange_request": ex_id, "rating": 1},
            format="json",
        ).status_code
        == 403
    )

    # Invalid rating rejected
    assert (
        bob_c.post(
            reverse("reviews-create"),
            {"exchange_request": ex_id, "rating": 6},
            format="json",
        ).status_code
        == 400
    )

    # Bob rates Alice 5 stars
    rev = bob_c.post(
        reverse("reviews-create"),
        {"exchange_request": ex_id, "rating": 5, "comment": "Friendly and punctual!"},
        format="json",
    )
    assert rev.status_code == 201
    assert str(rev.data["reviewed_user_id"]) == str(alice.id)
    assert "email" not in rev.data["reviewer"]

    # Duplicate review rejected (409)
    dup = bob_c.post(
        reverse("reviews-create"),
        {"exchange_request": ex_id, "rating": 4},
        format="json",
    )
    assert dup.status_code == 409

    # Average rating reflects on /users/me/ and /users/{id}/ and /users/{id}/reviews/
    assert alice_c.get(reverse("users-me")).data["average_rating"] == 5.0
    assert bob_c.get(reverse("users-detail", kwargs={"user_id": alice.id})).data["average_rating"] == 5.0

    reviews_list = bob_c.get(reverse("users-reviews", kwargs={"user_id": alice.id}))
    assert reviews_list.status_code == 200
    assert reviews_list.data["count"] == 1
    assert reviews_list.data["results"][0]["rating"] == 5
