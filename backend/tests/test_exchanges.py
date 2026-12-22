"""Tests for swap/giveaway exchange workflows, permissions, and PostgreSQL concurrency."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from django.contrib.auth import get_user_model
from django.db import connections
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.exchanges.models import ExchangeRequest, ExchangeStatus
from apps.exchanges.services import ExchangeConflictError, accept_exchange_request
from apps.listings.models import Listing, ListingStatus
from apps.users.services import issue_tokens_for_user

User = get_user_model()


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


def _make_listing(owner, *, title: str, listing_type: str = "SWAP", status: str = "AVAILABLE"):
    category = Category.objects.get(slug="musical-instruments")
    return Listing.objects.create(
        owner=owner,
        category=category,
        title=title,
        description=f"Well cared for {title.lower()} ready for reuse.",
        condition="GOOD",
        listing_type=listing_type,
        status=status,
        city="Kochi",
    )


@pytest.mark.django_db
def test_full_swap_workflow_closes_conflicting_requests_and_updates_counts():
    alice = User.objects.create_user(email="alice@example.com", password="StrongPassword!123")
    bob = User.objects.create_user(email="bob@example.com", password="StrongPassword!123")
    charlie = User.objects.create_user(email="charlie@example.com", password="StrongPassword!123")

    guitar = _make_listing(alice, title="Guitar")
    bike = _make_listing(bob, title="Bicycle")
    keyboard = _make_listing(charlie, title="Keyboard")

    alice_client = _auth_client(alice)
    bob_client = _auth_client(bob)
    charlie_client = _auth_client(charlie)

    # Bob offers Bike for Alice's Guitar
    r1 = bob_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(guitar.id), "offered_item": str(bike.id), "message": "Swap?"},
        format="json",
    )
    assert r1.status_code == 201
    ex1_id = r1.data["id"]

    # Charlie ALSO requests Alice's Guitar
    r2 = charlie_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(guitar.id), "offered_item": str(keyboard.id)},
        format="json",
    )
    assert r2.status_code == 201
    ex2_id = r2.data["id"]

    # Duplicate active request by Bob is rejected (409)
    dup = bob_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(guitar.id), "offered_item": str(bike.id)},
        format="json",
    )
    assert dup.status_code == 409

    # Sender (Bob) cannot accept his own sent request
    assert bob_client.post(reverse("exchanges-accept", kwargs={"exchange_id": ex1_id})).status_code == 403

    # Unrelated user (Charlie) cannot view Bob's exchange
    assert charlie_client.get(reverse("exchanges-detail", kwargs={"exchange_id": ex1_id})).status_code == 403

    # Alice accepts Bob's request -> both items RESERVED, Charlie's pending request REJECTED
    acc = alice_client.post(reverse("exchanges-accept", kwargs={"exchange_id": ex1_id}))
    assert acc.status_code == 200
    assert acc.data["status"] == ExchangeStatus.ACCEPTED

    guitar.refresh_from_db()
    bike.refresh_from_db()
    assert guitar.status == ListingStatus.RESERVED
    assert bike.status == ListingStatus.RESERVED
    assert ExchangeRequest.objects.get(pk=ex2_id).status == ExchangeStatus.REJECTED

    # Alice confirms completion -> AWAITING_CONFIRMATION (idempotent if repeated)
    c1 = alice_client.post(reverse("exchanges-complete", kwargs={"exchange_id": ex1_id}))
    assert c1.status_code == 200
    assert c1.data["status"] == ExchangeStatus.AWAITING_CONFIRMATION

    c1_repeat = alice_client.post(reverse("exchanges-complete", kwargs={"exchange_id": ex1_id}))
    assert c1_repeat.status_code == 200
    assert c1_repeat.data["status"] == ExchangeStatus.AWAITING_CONFIRMATION

    # Bob confirms completion -> COMPLETED, both listings COMPLETED
    c2 = bob_client.post(reverse("exchanges-complete", kwargs={"exchange_id": ex1_id}))
    assert c2.status_code == 200
    assert c2.data["status"] == ExchangeStatus.COMPLETED

    guitar.refresh_from_db()
    bike.refresh_from_db()
    assert guitar.status == ListingStatus.COMPLETED
    assert bike.status == ListingStatus.COMPLETED

    # Completed exchange count updates on /users/me/
    assert alice_client.get(reverse("users-me")).data["completed_exchanges_count"] == 1
    assert bob_client.get(reverse("users-me")).data["completed_exchanges_count"] == 1


@pytest.mark.django_db
def test_giveaway_cancel_releases_item_and_dispute_blocks_completion():
    owner = User.objects.create_user(email="giver@example.com", password="StrongPassword!123")
    taker = User.objects.create_user(email="taker@example.com", password="StrongPassword!123")
    books = _make_listing(owner, title="Free Novels", listing_type="GIVEAWAY")
    swap_item = _make_listing(taker, title="Lamp", listing_type="SWAP")

    owner_client = _auth_client(owner)
    taker_client = _auth_client(taker)

    # Giveaway must NOT include an offered item
    bad = taker_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(books.id), "offered_item": str(swap_item.id)},
        format="json",
    )
    assert bad.status_code == 400

    # Valid giveaway request
    req = taker_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(books.id), "message": "I can pick it up tomorrow."},
        format="json",
    )
    assert req.status_code == 201
    ex_id = req.data["id"]

    # Accept reserves listing
    assert owner_client.post(reverse("exchanges-accept", kwargs={"exchange_id": ex_id})).status_code == 200
    books.refresh_from_db()
    assert books.status == ListingStatus.RESERVED

    # Cancel releases listing back to AVAILABLE
    cancel = taker_client.post(reverse("exchanges-cancel", kwargs={"exchange_id": ex_id}))
    assert cancel.status_code == 200
    assert cancel.data["status"] == ExchangeStatus.CANCELLED
    books.refresh_from_db()
    assert books.status == ListingStatus.AVAILABLE

    # Re-request, accept, then flag DISPUTED — cannot auto-complete
    req2 = taker_client.post(
        reverse("exchanges-list-create"),
        {"requested_item": str(books.id)},
        format="json",
    )
    ex2_id = req2.data["id"]
    assert owner_client.post(reverse("exchanges-accept", kwargs={"exchange_id": ex2_id})).status_code == 200

    dispute = owner_client.post(
        reverse("exchanges-dispute", kwargs={"exchange_id": ex2_id}),
        {"reason": "Item condition mismatch"},
        format="json",
    )
    assert dispute.status_code == 200
    assert dispute.data["status"] == ExchangeStatus.DISPUTED

    complete_attempt = taker_client.post(reverse("exchanges-complete", kwargs={"exchange_id": ex2_id}))
    assert complete_attempt.status_code == 409


@pytest.mark.django_db
def test_exchange_validation_rules():
    a = User.objects.create_user(email="a@example.com", password="StrongPassword!123")
    b = User.objects.create_user(email="b@example.com", password="StrongPassword!123")
    c = User.objects.create_user(email="c@example.com", password="StrongPassword!123")

    a_item = _make_listing(a, title="A Guitar")
    b_item = _make_listing(b, title="B Cycle")
    c_item = _make_listing(c, title="C Watch")
    a_give = _make_listing(a, title="A Free Book", listing_type="GIVEAWAY")

    a_client = _auth_client(a)

    # Cannot request own item
    assert (
        a_client.post(
            reverse("exchanges-list-create"),
            {"requested_item": str(a_item.id), "offered_item": str(a_item.id)},
            format="json",
        ).status_code
        == 400
    )

    # Swap requires offered_item
    assert (
        a_client.post(
            reverse("exchanges-list-create"),
            {"requested_item": str(b_item.id)},
            format="json",
        ).status_code
        == 400
    )

    # Cannot offer someone else's item
    assert (
        a_client.post(
            reverse("exchanges-list-create"),
            {"requested_item": str(b_item.id), "offered_item": str(c_item.id)},
            format="json",
        ).status_code
        == 403
    )

    # Cannot offer a GIVEAWAY item in a SWAP
    assert (
        a_client.post(
            reverse("exchanges-list-create"),
            {"requested_item": str(b_item.id), "offered_item": str(a_give.id)},
            format="json",
        ).status_code
        == 400
    )


@pytest.mark.django_db(transaction=True)
def test_concurrent_accept_allows_only_one_reservation():
    """Real PostgreSQL row-level locking test using two simultaneous threads."""
    owner = User.objects.create_user(email="conc_owner@example.com", password="StrongPassword!123")
    u1 = User.objects.create_user(email="conc_u1@example.com", password="StrongPassword!123")
    u2 = User.objects.create_user(email="conc_u2@example.com", password="StrongPassword!123")

    target = _make_listing(owner, title="Popular Giveaway", listing_type="GIVEAWAY")
    ex1 = ExchangeRequest.objects.create(
        sender=u1,
        receiver=owner,
        requested_item=target,
        request_type="GIVEAWAY",
        status=ExchangeStatus.PENDING,
    )
    ex2 = ExchangeRequest.objects.create(
        sender=u2,
        receiver=owner,
        requested_item=target,
        request_type="GIVEAWAY",
        status=ExchangeStatus.PENDING,
    )

    barrier = Barrier(2)

    def worker(exchange_id):
        connections.close_all()
        barrier.wait()
        try:
            accept_exchange_request(exchange_id=exchange_id, actor=owner)
            return "accepted"
        except ExchangeConflictError:
            return "conflict"
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(worker, [ex1.id, ex2.id]))

    assert sorted(results) == ["accepted", "conflict"]
    target.refresh_from_db()
    assert target.status == ListingStatus.RESERVED

    statuses = sorted(ExchangeRequest.objects.filter(pk__in=[ex1.id, ex2.id]).values_list("status", flat=True))
    assert statuses == [ExchangeStatus.ACCEPTED, ExchangeStatus.REJECTED]
