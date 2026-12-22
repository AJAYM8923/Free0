"""Regression tests for deployment preparation: Cloudinary, avatars, email, Sentry, config."""
import io
import json
import os
import subprocess
import sys
from unittest.mock import MagicMock, patch

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.mail import EmailMessage
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.categories.seed_data import INITIAL_CATEGORIES
from apps.listings.media import MediaUploadError, save_listing_image
from apps.listings.models import Listing, ListingImage
from apps.users.services import issue_tokens_for_user
from common.email_backends import BrevoHTTPSBackend, ResendHTTPSBackend
from common.sentry import before_send_scrub, init_sentry

User = get_user_model()


def _make_image_file(name="photo.png", fmt="PNG", size=(64, 64), content_type="image/png"):
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=(0, 101, 72))
    img.save(buf, format=fmt)
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type=content_type)


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


@pytest.mark.django_db
@override_settings(
    USE_CLOUDINARY=True,
    CLOUDINARY_CLOUD_NAME="demo",
    CLOUDINARY_API_KEY="key",
    CLOUDINARY_API_SECRET="secret",
)
def test_cloudinary_listing_upload_success_and_failure():
    user = User.objects.create_user(email="cloud@example.com", password="StrongPassword!123")
    user.profile.city = "Kochi"
    user.profile.save()
    category = Category.objects.first()
    client = _auth_client(user)

    # Success path (mocked Cloudinary upload)
    with patch("cloudinary.uploader.upload") as mock_upload:
        mock_upload.return_value = {
            "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/free0/listings/abc.jpg",
            "public_id": "free0/listings/test/item_123",
        }
        resp = client.post(
            reverse("listings-list-create"),
            {
                "title": "Wooden Chair",
                "description": "Sturdy wooden chair in good condition.",
                "category": str(category.id),
                "condition": "GOOD",
                "listing_type": "SWAP",
                "city": "Kochi",
                "images": [_make_image_file("chair.png")],
            },
            format="multipart",
        )
    assert resp.status_code == 201
    assert resp.data["images"][0]["image_url"].startswith("https://res.cloudinary.com/")
    assert Listing.objects.filter(title="Wooden Chair").count() == 1
    assert ListingImage.objects.count() == 1

    # Failure path: Cloudinary error leaves no orphan listing or image record
    with patch("cloudinary.uploader.upload", side_effect=RuntimeError("network boom")):
        fail_resp = client.post(
            reverse("listings-list-create"),
            {
                "title": "Broken Upload Item",
                "description": "Should roll back when Cloudinary fails.",
                "category": str(category.id),
                "condition": "GOOD",
                "listing_type": "GIVEAWAY",
                "city": "Kochi",
                "images": [_make_image_file("chair2.png")],
            },
            format="multipart",
        )
    assert fail_resp.status_code == 502
    assert Listing.objects.filter(title="Broken Upload Item").count() == 0
    assert ListingImage.objects.count() == 1


@pytest.mark.django_db
@override_settings(
    USE_CLOUDINARY=True,
    CLOUDINARY_CLOUD_NAME="demo",
    CLOUDINARY_API_KEY="key",
    CLOUDINARY_API_SECRET="secret",
)
def test_avatar_upload_replace_delete_and_failure_safety(django_capture_on_commit_callbacks):
    user = User.objects.create_user(email="avatar@example.com", password="StrongPassword!123")
    client = _auth_client(user)

    # Unauthenticated request denied
    assert APIClient().post(reverse("users-me-avatar")).status_code == 401

    # Invalid file rejected
    bad = SimpleUploadedFile("notes.txt", b"not an image", content_type="text/plain")
    assert client.post(reverse("users-me-avatar"), {"avatar": bad}, format="multipart").status_code == 400

    # First upload succeeds
    with patch("cloudinary.uploader.upload") as mock_upload:
        mock_upload.return_value = {
            "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/free0/avatars/one.jpg",
            "public_id": "free0/avatars/user/avatar_one",
        }
        resp = client.post(
            reverse("users-me-avatar"),
            {"avatar": _make_image_file("me.png")},
            format="multipart",
        )
    assert resp.status_code == 200
    assert resp.data["avatar_url"].endswith("one.jpg")
    assert resp.data["avatar_storage_id"] == "free0/avatars/user/avatar_one"

    # Replacement failure keeps existing avatar untouched
    with patch("cloudinary.uploader.upload", side_effect=RuntimeError("boom")):
        fail = client.post(
            reverse("users-me-avatar"),
            {"avatar": _make_image_file("me2.png")},
            format="multipart",
        )
    assert fail.status_code == 502
    user.profile.refresh_from_db()
    assert user.profile.avatar_storage_id == "free0/avatars/user/avatar_one"

    # Replacement success schedules cleanup of old avatar after commit
    with patch("cloudinary.uploader.upload") as mock_upload, patch(
        "cloudinary.uploader.destroy"
    ) as mock_destroy:
        mock_upload.return_value = {
            "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/free0/avatars/two.jpg",
            "public_id": "free0/avatars/user/avatar_two",
        }
        with django_capture_on_commit_callbacks(execute=True):
            replace_resp = client.post(
                reverse("users-me-avatar"),
                {"avatar": _make_image_file("me2.png")},
                format="multipart",
            )
    assert replace_resp.status_code == 200
    assert replace_resp.data["avatar_storage_id"] == "free0/avatars/user/avatar_two"
    mock_destroy.assert_called_once_with(
        "free0/avatars/user/avatar_one", resource_type="image", invalidate=True
    )

    # PATCH /users/me/ ignores avatar_url / avatar_storage_id injection
    patch_resp = client.patch(
        reverse("users-me"),
        {
            "display_name": "Safe Name",
            "avatar_url": "https://evil.example/fake.png",
            "avatar_storage_id": "free0/avatars/other/victim",
        },
        format="json",
    )
    assert patch_resp.status_code == 200
    assert patch_resp.data["display_name"] == "Safe Name"
    assert patch_resp.data["avatar_storage_id"] == "free0/avatars/user/avatar_two"

    # Delete avatar clears fields and cleans up Cloudinary asset
    with patch("cloudinary.uploader.destroy") as mock_destroy:
        with django_capture_on_commit_callbacks(execute=True):
            del_resp = client.delete(reverse("users-me-avatar"))
    assert del_resp.status_code == 200
    assert del_resp.data["avatar_url"] == ""
    assert del_resp.data["avatar_storage_id"] == ""
    mock_destroy.assert_called_once_with(
        "free0/avatars/user/avatar_two", resource_type="image", invalidate=True
    )


@override_settings(
    USE_CLOUDINARY=True,
    CLOUDINARY_CLOUD_NAME="demo",
    CLOUDINARY_API_KEY="key",
    CLOUDINARY_API_SECRET="secret",
)
def test_cloudinary_missing_secure_url_raises_media_upload_error():
    with patch("cloudinary.uploader.upload", return_value={"public_id": "free0/x"}):
        with pytest.raises(MediaUploadError):
            save_listing_image(
                listing_id="00000000-0000-0000-0000-000000000001",
                uploaded_file=_make_image_file(),
            )


@override_settings(BREVO_API_KEY="brevo-test-key", DEFAULT_FROM_EMAIL="Free0 <noreply@free0.app>")
def test_brevo_https_email_backend_sends_payload():
    fake_resp = MagicMock()
    fake_resp.status = 201
    fake_resp.__enter__.return_value = fake_resp
    fake_resp.__exit__.return_value = False

    with patch("common.email_backends.urlopen", return_value=fake_resp) as mock_open:
        backend = BrevoHTTPSBackend(fail_silently=False)
        msg = EmailMessage(
            subject="Reset your Free0 password",
            body="UID: abc",
            from_email="Free0 <noreply@free0.app>",
            to=["user@example.com"],
        )
        sent = backend.send_messages([msg])

    assert sent == 1
    req = mock_open.call_args.args[0]
    assert req.full_url == "https://api.brevo.com/v3/smtp/email"
    assert req.get_header("Api-key") == "brevo-test-key"
    payload = json.loads(req.data.decode("utf-8"))
    assert payload["sender"]["email"] == "noreply@free0.app"
    assert payload["to"] == [{"email": "user@example.com"}]


@override_settings(RESEND_API_KEY="resend-test-key", DEFAULT_FROM_EMAIL="Free0 <noreply@free0.app>")
def test_resend_https_email_backend_sends_payload():
    fake_resp = MagicMock()
    fake_resp.status = 200
    fake_resp.__enter__.return_value = fake_resp
    fake_resp.__exit__.return_value = False

    with patch("common.email_backends.urlopen", return_value=fake_resp) as mock_open:
        backend = ResendHTTPSBackend(fail_silently=False)
        msg = EmailMessage(
            subject="Reset your Free0 password",
            body="UID: abc",
            from_email="Free0 <noreply@free0.app>",
            to=["user@example.com"],
        )
        sent = backend.send_messages([msg])

    assert sent == 1
    req = mock_open.call_args.args[0]
    assert req.full_url == "https://api.resend.com/emails"
    assert req.get_header("Authorization") == "Bearer resend-test-key"


def test_brevo_missing_api_key_raises_when_not_silent():
    with override_settings(BREVO_API_KEY=""):
        backend = BrevoHTTPSBackend(fail_silently=False)
        msg = EmailMessage("S", "B", "a@b.com", ["c@d.com"])
        with pytest.raises(RuntimeError, match="BREVO_API_KEY"):
            backend.send_messages([msg])


def test_sentry_before_send_scrubs_sensitive_fields():
    event = {
        "request": {
            "headers": {"Authorization": "Bearer secret", "Cookie": "sid=1", "Accept": "application/json"},
            "data": {
                "email": "user@example.com",
                "password": "secret-password",
                "refresh": "jwt-refresh",
                "content": "Private chat message",
                "latitude": 10.015,
                "longitude": 76.341,
                "title": "Guitar",
            },
            "cookies": {"session": "xyz"},
            "query_string": "token=abc",
        },
        "user": {"id": "uuid-123", "email": "user@example.com", "ip_address": "1.2.3.4"},
        "extra": {"api-key": "k123", "safe": "ok"},
    }
    cleaned = before_send_scrub(event, {})
    assert cleaned is not None
    assert cleaned["request"]["headers"]["Authorization"] == "[Filtered]"
    assert cleaned["request"]["headers"]["Cookie"] == "[Filtered]"
    assert cleaned["request"]["headers"]["Accept"] == "application/json"
    assert cleaned["request"]["data"]["email"] == "[Filtered]"
    assert cleaned["request"]["data"]["password"] == "[Filtered]"
    assert cleaned["request"]["data"]["refresh"] == "[Filtered]"
    assert cleaned["request"]["data"]["content"] == "[Filtered]"
    assert cleaned["request"]["data"]["latitude"] == "[Filtered]"
    assert cleaned["request"]["data"]["longitude"] == "[Filtered]"
    assert cleaned["request"]["data"]["title"] == "Guitar"
    assert cleaned["request"]["cookies"] == "[Filtered]"
    assert cleaned["request"]["query_string"] == "[Filtered]"
    assert cleaned["user"] == {"id": "uuid-123"}
    assert cleaned["extra"]["api-key"] == "[Filtered]"
    assert cleaned["extra"]["safe"] == "ok"


def test_sentry_init_noop_without_dsn():
    assert init_sentry(dsn="", environment="test", release="0.1.0-beta.1") is False


@pytest.mark.django_db
def test_seed_categories_command_is_idempotent():
    from django.core.management import call_command

    initial_count = Category.objects.count()
    assert initial_count == len(INITIAL_CATEGORIES)
    call_command("seed_categories")
    call_command("seed_categories")
    assert Category.objects.count() == initial_count


def test_production_settings_requires_cloudinary_when_enabled():
    env = os.environ.copy()
    env.update(
        {
            "DJANGO_SETTINGS_MODULE": "config.settings.production",
            "DJANGO_SECRET_KEY": "a" * 60,
            "ALLOWED_HOSTS": "free0.onrender.com",
            "DATABASE_URL": "postgresql://u:p@localhost:5432/free0_db",
            "REQUIRE_CLOUDINARY": "True",
            "CLOUDINARY_CLOUD_NAME": "",
            "CLOUDINARY_API_KEY": "",
            "CLOUDINARY_API_SECRET": "",
            "SENTRY_DSN": "",
        }
    )
    proc = subprocess.run(
        [sys.executable, "-c", "import config.settings.production"],
        cwd=os.path.join(os.path.dirname(__file__), ".."),
        env=env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode != 0
    assert "CLOUDINARY_CLOUD_NAME" in proc.stderr


@pytest.mark.django_db
@override_settings(SECURE_SSL_REDIRECT=True, SECURE_REDIRECT_EXEMPT=[r"^api/v1/health/$"])
def test_health_endpoint_exempt_from_ssl_redirect():
    client = APIClient()
    resp = client.get(reverse("health-check"))
    assert resp.status_code == 200
    assert resp.data["status"] == "ok"
