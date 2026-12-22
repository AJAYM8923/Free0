"""Tests for listings CRUD, image validation, privacy, and permissions."""
import io

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.categories.models import Category
from apps.listings.models import Listing, ListingStatus
from apps.users.services import issue_tokens_for_user

User = get_user_model()


def _auth_client(user) -> APIClient:
    client = APIClient()
    tokens = issue_tokens_for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    return client


def _make_image(name: str = "photo.png", fmt: str = "PNG", size=(64, 64)) -> SimpleUploadedFile:
    buffer = io.BytesIO()
    Image.new("RGB", size, color=(22, 163, 74)).save(buffer, format=fmt)
    content_type = "image/jpeg" if fmt == "JPEG" else f"image/{fmt.lower()}"
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=content_type)


@pytest.fixture(autouse=True)
def temp_media_root(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path / "media"


@pytest.mark.django_db
def test_create_listing_with_images_and_privacy_guarantees():
    owner = User.objects.create_user(email="seller@example.com", password="StrongPassword!123")
    owner.profile.display_name = "Suresh"
    owner.profile.city = "Kochi"
    owner.profile.locality = "Edappally"
    owner.profile.save()

    category = Category.objects.get(slug="musical-instruments")
    client = _auth_client(owner)

    response = client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Acoustic Guitar",
            "description": "Lightly used acoustic guitar in great condition.",
            "condition": "LIKE_NEW",
            "listing_type": "SWAP",
            "latitude": "10.026069",
            "longitude": "76.312475",
            "images": [_make_image("front.png", "PNG"), _make_image("back.jpg", "JPEG")],
        },
        format="multipart",
    )

    assert response.status_code == 201
    assert response.data["title"] == "Acoustic Guitar"
    assert response.data["city"] == "Kochi"
    assert response.data["locality"] == "Edappally"
    assert response.data["status"] == "AVAILABLE"
    assert len(response.data["images"]) == 2

    # Never expose private fields in listing response
    assert "latitude" not in response.data
    assert "longitude" not in response.data
    assert "email" not in response.data["owner"]
    assert "storage_id" not in response.data["images"][0]

    # Public feed includes the new listing
    anon = APIClient()
    list_resp = anon.get(reverse("listings-list-create"))
    assert list_resp.status_code == 200
    assert list_resp.data["count"] == 1


@pytest.mark.django_db
def test_create_listing_rejects_rental_and_invalid_images():
    owner = User.objects.create_user(email="u1@example.com", password="StrongPassword!123")
    category = Category.objects.get(slug="books")
    client = _auth_client(owner)

    # Rental is excluded from MVP
    rental_resp = client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Camera Rental",
            "description": "Should not be accepted in MVP.",
            "condition": "GOOD",
            "listing_type": "RENTAL",
            "city": "Kochi",
        },
        format="json",
    )
    assert rental_resp.status_code == 400
    assert "listing_type" in rental_resp.data

    # Fake/spoofed image file rejected
    fake_img = SimpleUploadedFile("fake.jpg", b"not actually an image", content_type="image/jpeg")
    bad_img_resp = client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Novel Set",
            "description": "Classic Malayalam novels in good shape.",
            "condition": "GOOD",
            "listing_type": "GIVEAWAY",
            "city": "Kochi",
            "images": [fake_img],
        },
        format="multipart",
    )
    assert bad_img_resp.status_code == 400
    assert Listing.objects.count() == 0

    # More than 6 images rejected
    too_many = [_make_image(f"img{i}.png") for i in range(7)]
    many_resp = client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Novel Set",
            "description": "Classic Malayalam novels in good shape.",
            "condition": "GOOD",
            "listing_type": "GIVEAWAY",
            "city": "Kochi",
            "images": too_many,
        },
        format="multipart",
    )
    assert many_resp.status_code == 400
    assert "images" in many_resp.data


@pytest.mark.django_db
def test_listing_ownership_status_guards_and_soft_delete():
    owner = User.objects.create_user(email="owner@example.com", password="StrongPassword!123")
    other = User.objects.create_user(email="other@example.com", password="StrongPassword!123")
    category = Category.objects.get(slug="furniture")

    owner_client = _auth_client(owner)
    other_client = _auth_client(other)

    created = owner_client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Study Table",
            "description": "Solid wooden study table with drawer.",
            "condition": "GOOD",
            "listing_type": "SWAP",
            "city": "Thrissur",
            "images": [_make_image("table.png")],
        },
        format="multipart",
    )
    assert created.status_code == 201
    listing_id = created.data["id"]
    image_id = created.data["images"][0]["id"]
    detail_url = reverse("listings-detail", kwargs={"listing_id": listing_id})

    # Another user cannot edit, delete, or remove images
    assert other_client.patch(detail_url, {"title": "Hijacked"}, format="json").status_code == 403
    assert other_client.delete(detail_url).status_code == 403
    assert (
        other_client.delete(
            reverse(
                "listings-images-delete",
                kwargs={"listing_id": listing_id, "image_id": image_id},
            )
        ).status_code
        == 403
    )

    # Owner cannot jump directly to RESERVED or COMPLETED
    bad_status = owner_client.patch(detail_url, {"status": "RESERVED"}, format="json")
    assert bad_status.status_code == 400

    # Owner can pause (INACTIVE); hidden from public but visible to owner
    pause = owner_client.patch(detail_url, {"status": "INACTIVE"}, format="json")
    assert pause.status_code == 200
    assert pause.data["status"] == "INACTIVE"
    assert APIClient().get(detail_url).status_code == 404
    assert owner_client.get(detail_url).status_code == 200

    # Cannot delete a RESERVED listing
    Listing.objects.filter(pk=listing_id).update(status=ListingStatus.RESERVED)
    assert owner_client.delete(detail_url).status_code == 400

    # Soft delete when AVAILABLE hides from /my/ and public feed
    Listing.objects.filter(pk=listing_id).update(status=ListingStatus.AVAILABLE)
    del_resp = owner_client.delete(detail_url)
    assert del_resp.status_code == 200
    assert Listing.objects.get(pk=listing_id).status == ListingStatus.REMOVED
    assert owner_client.get(reverse("listings-my")).data["count"] == 0
    assert APIClient().get(detail_url).status_code == 404
    assert owner_client.get(detail_url).status_code == 404


@pytest.mark.django_db
def test_my_listings_only_returns_current_users_items():
    u1 = User.objects.create_user(email="one@example.com", password="StrongPassword!123")
    u2 = User.objects.create_user(email="two@example.com", password="StrongPassword!123")
    category = Category.objects.get(slug="tools")

    Listing.objects.create(
        owner=u1,
        category=category,
        title="Hammer Drill",
        description="Working Bosch hammer drill for home projects.",
        condition="GOOD",
        listing_type="SWAP",
        city="Kochi",
    )
    Listing.objects.create(
        owner=u2,
        category=category,
        title="Wrench Set",
        description="Complete chrome wrench set in case.",
        condition="LIKE_NEW",
        listing_type="GIVEAWAY",
        city="Kozhikode",
    )

    resp = _auth_client(u1).get(reverse("listings-my"))
    assert resp.status_code == 200
    assert resp.data["count"] == 1
    assert resp.data["results"][0]["title"] == "Hammer Drill"


@pytest.mark.django_db
def test_upload_and_delete_additional_listing_image():
    owner = User.objects.create_user(email="imgowner@example.com", password="StrongPassword!123")
    category = Category.objects.get(slug="electronics")
    client = _auth_client(owner)

    created = client.post(
        reverse("listings-list-create"),
        {
            "category": str(category.id),
            "title": "Bluetooth Speaker",
            "description": "Portable speaker with strong battery life.",
            "condition": "GOOD",
            "listing_type": "SWAP",
            "city": "Kochi",
        },
        format="json",
    )
    listing_id = created.data["id"]

    upload = client.post(
        reverse("listings-images-upload", kwargs={"listing_id": listing_id}),
        {"images": [_make_image("speaker.webp", "WEBP")]},
        format="multipart",
    )
    assert upload.status_code == 201
    assert len(upload.data) == 1
    image_id = upload.data[0]["id"]

    delete = client.delete(
        reverse(
            "listings-images-delete",
            kwargs={"listing_id": listing_id, "image_id": image_id},
        )
    )
    assert delete.status_code == 200
    assert Listing.objects.get(pk=listing_id).images.count() == 0
