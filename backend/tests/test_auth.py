"""Tests for authentication API endpoints."""
import re

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.mark.django_db
def test_register_creates_user_profile_and_returns_tokens():
    client = APIClient()
    response = client.post(
        reverse("auth-register"),
        {
            "email": "Anju@Example.COM",
            "display_name": "  Anju Nair ",
            "password": "StrongPassword!123",
            "password_confirm": "StrongPassword!123",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["user"]["email"] == "anju@example.com"
    assert response.data["user"]["display_name"] == "Anju Nair"
    assert response.data["user"]["email_verified"] is False
    assert "access" in response.data["tokens"]
    assert "refresh" in response.data["tokens"]
    assert User.objects.filter(email="anju@example.com").exists()


@pytest.mark.django_db
def test_register_rejects_duplicate_email_case_insensitively():
    User.objects.create_user(email="ravi@example.com", password="StrongPassword!123")
    client = APIClient()
    response = client.post(
        reverse("auth-register"),
        {
            "email": "RAVI@example.com",
            "display_name": "Ravi",
            "password": "StrongPassword!123",
            "password_confirm": "StrongPassword!123",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "email" in response.data


@pytest.mark.django_db
def test_register_rejects_mismatched_or_weak_password():
    client = APIClient()
    mismatch = client.post(
        reverse("auth-register"),
        {
            "email": "meera@example.com",
            "display_name": "Meera",
            "password": "StrongPassword!123",
            "password_confirm": "Different!123",
        },
        format="json",
    )
    assert mismatch.status_code == 400
    assert "password_confirm" in mismatch.data

    weak = client.post(
        reverse("auth-register"),
        {
            "email": "meera@example.com",
            "display_name": "Meera",
            "password": "password",
            "password_confirm": "password",
        },
        format="json",
    )
    assert weak.status_code == 400


@pytest.mark.django_db
def test_login_refresh_rotation_and_logout_blacklist():
    User.objects.create_user(email="kiran@example.com", password="StrongPassword!123")
    client = APIClient()

    # Invalid login returns generic 401
    bad_login = client.post(
        reverse("auth-login"),
        {"email": "kiran@example.com", "password": "WrongPassword!1"},
        format="json",
    )
    assert bad_login.status_code == 401

    # Valid login (case-insensitive email)
    login = client.post(
        reverse("auth-login"),
        {"email": "KIRAN@example.com", "password": "StrongPassword!123"},
        format="json",
    )
    assert login.status_code == 200
    access = login.data["tokens"]["access"]
    refresh = login.data["tokens"]["refresh"]

    # Refresh rotates and blacklists old refresh token
    refreshed = client.post(
        reverse("auth-refresh"),
        {"refresh": refresh},
        format="json",
    )
    assert refreshed.status_code == 200
    new_refresh = refreshed.data["refresh"]
    assert new_refresh != refresh

    reuse_old = client.post(
        reverse("auth-refresh"),
        {"refresh": refresh},
        format="json",
    )
    assert reuse_old.status_code == 401

    # Logout blacklists new refresh token
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    logout = client.post(
        reverse("auth-logout"),
        {"refresh": new_refresh},
        format="json",
    )
    assert logout.status_code == 200

    reuse_after_logout = client.post(
        reverse("auth-refresh"),
        {"refresh": new_refresh},
        format="json",
    )
    assert reuse_after_logout.status_code == 401


@pytest.mark.django_db
def test_password_reset_flow_and_no_enumeration():
    User.objects.create_user(email="dev@example.com", password="OldPassword!123")
    client = APIClient()

    # Unknown email returns exact same 200 message and sends no email
    unknown_resp = client.post(
        reverse("auth-password-reset"),
        {"email": "nobody@example.com"},
        format="json",
    )
    assert unknown_resp.status_code == 200
    assert len(mail.outbox) == 0

    # Known email returns identical detail and dispatches token email
    known_resp = client.post(
        reverse("auth-password-reset"),
        {"email": "dev@example.com"},
        format="json",
    )
    assert known_resp.status_code == 200
    assert known_resp.data["detail"] == unknown_resp.data["detail"]
    assert len(mail.outbox) == 1

    body = mail.outbox[0].body
    uid_match = re.search(r"UID:\s+(\S+)", body)
    token_match = re.search(r"Token:\s+(\S+)", body)
    assert uid_match and token_match

    # Log in first to obtain a refresh token that should be revoked on reset
    login = client.post(
        reverse("auth-login"),
        {"email": "dev@example.com", "password": "OldPassword!123"},
        format="json",
    )
    old_refresh = login.data["tokens"]["refresh"]

    # Confirm reset
    confirm = client.post(
        reverse("auth-password-reset-confirm"),
        {
            "uid": uid_match.group(1),
            "token": token_match.group(1),
            "new_password": "BrandNewPassword!456",
            "new_password_confirm": "BrandNewPassword!456",
        },
        format="json",
    )
    assert confirm.status_code == 200

    # Existing refresh token is now revoked
    refresh_attempt = client.post(
        reverse("auth-refresh"),
        {"refresh": old_refresh},
        format="json",
    )
    assert refresh_attempt.status_code == 401

    # Old password fails, new password succeeds
    old_login = client.post(
        reverse("auth-login"),
        {"email": "dev@example.com", "password": "OldPassword!123"},
        format="json",
    )
    assert old_login.status_code == 401

    new_login = client.post(
        reverse("auth-login"),
        {"email": "dev@example.com", "password": "BrandNewPassword!456"},
        format="json",
    )
    assert new_login.status_code == 200


@pytest.mark.django_db
def test_auth_login_is_rate_limited(monkeypatch):
    from common.throttles import AuthLoginThrottle

    monkeypatch.setattr(AuthLoginThrottle, "THROTTLE_RATES", {"auth_login": "2/hour"})
    client = APIClient()
    url = reverse("auth-login")
    payload = {"email": "rate@example.com", "password": "WrongPassword!1"}
    assert client.post(url, payload, format="json").status_code == 401
    assert client.post(url, payload, format="json").status_code == 401
    assert client.post(url, payload, format="json").status_code == 429
