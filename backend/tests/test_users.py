"""Tests for user profile API endpoints and privacy rules."""
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.users.services import issue_tokens_for_user

User = get_user_model()


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


@pytest.mark.django_db
def test_users_me_requires_authentication():
    client = APIClient()
    assert client.get(reverse("users-me")).status_code == 401
    assert client.patch(reverse("users-me"), {"display_name": "Nope"}, format="json").status_code == 401
    assert client.delete(reverse("users-me"), {"password": "x"}, format="json").status_code == 401


@pytest.mark.django_db
def test_get_and_patch_users_me_protects_readonly_fields():
    user = User.objects.create_user(email="maya@example.com", password="StrongPassword!123")
    client = _auth_client(user)

    get_resp = client.get(reverse("users-me"))
    assert get_resp.status_code == 200
    assert get_resp.data["email"] == "maya@example.com"
    assert get_resp.data["display_name"] == "maya"

    patch_resp = client.patch(
        reverse("users-me"),
        {
            "display_name": "Maya Menon",
            "bio": "Sharing books and kitchenware in Kochi.",
            "city": "Kochi",
            "locality": "Kakkanad",
            "latitude": "10.015861",
            "longitude": "76.341866",
            # Attempt privilege escalation / read-only field overwrite
            "email": "hacked@example.com",
            "email_verified": True,
            "is_staff": True,
        },
        format="json",
    )
    assert patch_resp.status_code == 200
    assert patch_resp.data["display_name"] == "Maya Menon"
    assert patch_resp.data["city"] == "Kochi"
    assert patch_resp.data["locality"] == "Kakkanad"
    assert patch_resp.data["email"] == "maya@example.com"
    assert patch_resp.data["email_verified"] is False

    user.refresh_from_db()
    assert user.email == "maya@example.com"
    assert user.is_staff is False
    assert user.email_verified is False


@pytest.mark.django_db
def test_patch_users_me_validates_coordinate_bounds():
    user = User.objects.create_user(email="geo@example.com", password="StrongPassword!123")
    client = _auth_client(user)

    bad_lat = client.patch(reverse("users-me"), {"latitude": "95.0"}, format="json")
    assert bad_lat.status_code == 400
    assert "latitude" in bad_lat.data

    bad_lon = client.patch(reverse("users-me"), {"longitude": "190.0"}, format="json")
    assert bad_lon.status_code == 400
    assert "longitude" in bad_lon.data


@pytest.mark.django_db
def test_public_user_profile_hides_private_fields():
    owner = User.objects.create_user(email="owner@example.com", password="StrongPassword!123")
    owner.profile.display_name = "Arjun"
    owner.profile.city = "Thiruvananthapuram"
    owner.profile.locality = "Pattom"
    owner.profile.latitude = "8.524139"
    owner.profile.longitude = "76.936638"
    owner.profile.save()

    viewer = User.objects.create_user(email="viewer@example.com", password="StrongPassword!123")
    client = _auth_client(viewer)

    response = client.get(reverse("users-detail", kwargs={"user_id": owner.id}))
    assert response.status_code == 200
    assert response.data["display_name"] == "Arjun"
    assert response.data["city"] == "Thiruvananthapuram"
    assert response.data["locality"] == "Pattom"

    for private_field in ("email", "latitude", "longitude", "email_verified", "is_staff", "avatar_storage_id"):
        assert private_field not in response.data


@pytest.mark.django_db
def test_delete_users_me_requires_password_and_anonymizes_account():
    user = User.objects.create_user(email="leave@example.com", password="StrongPassword!123")
    user.profile.display_name = "Leaving User"
    user.profile.city = "Kozhikode"
    user.profile.save()

    tokens = issue_tokens_for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

    wrong_pw = client.delete(reverse("users-me"), {"password": "WrongPassword!"}, format="json")
    assert wrong_pw.status_code == 400

    deleted = client.delete(reverse("users-me"), {"password": "StrongPassword!123"}, format="json")
    assert deleted.status_code == 200

    user.refresh_from_db()
    assert user.is_active is False
    assert user.email == f"deleted-{user.id}@deleted.local"
    assert user.profile.display_name == "Deleted user"
    assert user.profile.city == ""

    # Refresh token is blacklisted
    refresh_resp = APIClient().post(
        reverse("auth-refresh"),
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_resp.status_code == 401

    # Deleted user is hidden from public profile lookups
    other = User.objects.create_user(email="other@example.com", password="StrongPassword!123")
    viewer_client = _auth_client(other)
    assert viewer_client.get(reverse("users-detail", kwargs={"user_id": user.id})).status_code == 404
