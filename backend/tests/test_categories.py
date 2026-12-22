"""Tests for Category endpoints and seeded MVP categories."""
import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.categories.models import Category


@pytest.mark.django_db
def test_categories_are_seeded_and_publicly_listed():
    client = APIClient()
    response = client.get(reverse("categories-list"))

    assert response.status_code == 200
    assert len(response.data) == 11
    slugs = {item["slug"] for item in response.data}
    assert {
        "electronics",
        "books",
        "furniture",
        "clothing",
        "sports-equipment",
        "musical-instruments",
        "home-and-kitchen",
        "tools",
        "toys",
        "vehicles-and-accessories",
        "others",
    }.issubset(slugs)


@pytest.mark.django_db
def test_inactive_categories_are_hidden():
    cat = Category.objects.get(slug="toys")
    cat.is_active = False
    cat.save(update_fields=["is_active"])

    client = APIClient()
    response = client.get(reverse("categories-list"))
    slugs = {item["slug"] for item in response.data}
    assert "toys" not in slugs
