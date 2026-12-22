"""Tests for listing discovery: search, filtering, sorting, pagination, and nearby."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.listings.models import Listing, ListingStatus

User = get_user_model()


@pytest.fixture
def seed_discovery_data(db):
    user = User.objects.create_user(email="disc@example.com", password="StrongPassword!123")
    user.profile.display_name = "Diya"
    user.profile.city = "Kochi"
    user.profile.save()

    books = Category.objects.get(slug="books")
    electronics = Category.objects.get(slug="electronics")
    sports = Category.objects.get(slug="sports-equipment")

    # Near Kakkanad, Kochi (10.0159, 76.3419)
    item_near = Listing.objects.create(
        owner=user,
        category=books,
        title="Malayalam Classics Collection",
        description="Five vintage Malayalam novels in neat condition.",
        condition="LIKE_NEW",
        listing_type="GIVEAWAY",
        city="Kochi",
        locality="Kakkanad",
        latitude="10.016000",
        longitude="76.342000",
    )
    # Edappally, Kochi (~4 km away)
    item_mid = Listing.objects.create(
        owner=user,
        category=sports,
        title="Road Bicycle Helmet",
        description="Medium helmet suitable for morning cycling.",
        condition="GOOD",
        listing_type="SWAP",
        city="Kochi",
        locality="Edappally",
        latitude="10.026069",
        longitude="76.312475",
    )
    # Thiruvananthapuram (~180 km away)
    item_far = Listing.objects.create(
        owner=user,
        category=electronics,
        title="Wireless Keyboard",
        description="Slim mechanical keyboard with USB-C cable.",
        condition="BRAND_NEW",
        listing_type="SWAP",
        city="Thiruvananthapuram",
        locality="Pattom",
        latitude="8.524139",
        longitude="76.936638",
    )
    # No coordinates
    item_no_geo = Listing.objects.create(
        owner=user,
        category=books,
        title="Python Cookbook",
        description="Clean paperback edition for Django developers.",
        condition="FAIR",
        listing_type="GIVEAWAY",
        city="Kozhikode",
    )
    # Inactive near Kakkanad — must never show up publicly
    Listing.objects.create(
        owner=user,
        category=books,
        title="Hidden Draft Book",
        description="Should not appear in discovery or nearby.",
        condition="GOOD",
        listing_type="GIVEAWAY",
        status=ListingStatus.INACTIVE,
        city="Kochi",
        latitude="10.016000",
        longitude="76.342000",
    )
    return {
        "near": item_near,
        "mid": item_mid,
        "far": item_far,
        "no_geo": item_no_geo,
        "books": books,
        "sports": sports,
    }


@pytest.mark.django_db
def test_search_and_filter_listings(seed_discovery_data):
    client = APIClient()
    url = reverse("listings-list-create")

    # Search by description keyword
    search_resp = client.get(url, {"search": "django"})
    assert search_resp.status_code == 200
    assert search_resp.data["count"] == 1
    assert search_resp.data["results"][0]["title"] == "Python Cookbook"

    # Filter by category slug & listing type
    filter_resp = client.get(
        url,
        {"category_slug": "books", "listing_type": "GIVEAWAY"},
    )
    assert filter_resp.status_code == 200
    assert filter_resp.data["count"] == 2

    # Filter by category UUID & condition
    cond_resp = client.get(
        url,
        {"category": str(seed_discovery_data["sports"].id), "condition": "GOOD"},
    )
    assert cond_resp.status_code == 200
    assert cond_resp.data["count"] == 1
    assert cond_resp.data["results"][0]["title"] == "Road Bicycle Helmet"

    # Filter by city (case-insensitive)
    city_resp = client.get(url, {"city": "thiruvananthapuram"})
    assert city_resp.status_code == 200
    assert city_resp.data["count"] == 1
    assert city_resp.data["results"][0]["title"] == "Wireless Keyboard"


@pytest.mark.django_db
def test_pagination_and_ordering(seed_discovery_data):
    client = APIClient()
    url = reverse("listings-list-create")

    page1 = client.get(url, {"page_size": 2, "ordering": "title"})
    assert page1.status_code == 200
    assert page1.data["count"] == 4
    assert len(page1.data["results"]) == 2
    assert page1.data["next"] is not None
    titles = [item["title"] for item in page1.data["results"]]
    assert titles == sorted(titles)

    page2 = client.get(url, {"page_size": 2, "page": 2, "ordering": "title"})
    assert page2.status_code == 200
    assert len(page2.data["results"]) == 2
    assert page2.data["next"] is None


@pytest.mark.django_db
def test_nearby_listings_distance_order_and_privacy(seed_discovery_data):
    client = APIClient()
    url = reverse("listings-nearby")

    resp = client.get(url, {"lat": 10.0159, "lon": 76.3419, "radius_km": 15})
    assert resp.status_code == 200
    assert resp.data["count"] == 2
    results = resp.data["results"]
    assert [r["title"] for r in results] == [
        "Malayalam Classics Collection",
        "Road Bicycle Helmet",
    ]
    assert results[0]["distance_km"] < results[1]["distance_km"]

    # Exact coordinates and owner email must remain hidden
    for item in results:
        assert "latitude" not in item
        assert "longitude" not in item
        assert "email" not in item["owner"]

    # Combined nearby + listing_type filter
    swap_only = client.get(
        url,
        {"lat": 10.0159, "lon": 76.3419, "radius_km": 15, "listing_type": "SWAP"},
    )
    assert swap_only.status_code == 200
    assert swap_only.data["count"] == 1
    assert swap_only.data["results"][0]["title"] == "Road Bicycle Helmet"

    # Larger radius includes Thiruvananthapuram
    wide = client.get(url, {"lat": 10.0159, "lon": 76.3419, "radius_km": 250})
    assert wide.status_code == 200
    assert wide.data["count"] == 3


@pytest.mark.django_db
def test_nearby_rejects_invalid_parameters():
    client = APIClient()
    url = reverse("listings-nearby")
    assert client.get(url).status_code == 400
    assert client.get(url, {"lat": 120, "lon": 76}).status_code == 400
    assert client.get(url, {"lat": 10, "lon": 76, "radius_km": 0}).status_code == 400
    assert client.get(url, {"lat": 10, "lon": 76, "radius_km": 900}).status_code == 400
