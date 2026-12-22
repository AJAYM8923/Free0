"""Business logic services for listing CRUD and image management."""
from typing import Any

from django.core.files.uploadedfile import UploadedFile
from django.db import transaction
from rest_framework.exceptions import ValidationError

from .media import (
    MAX_IMAGES_PER_LISTING,
    delete_listing_image_file,
    save_listing_image,
)
from .models import Listing, ListingImage, ListingStatus

OWNER_EDITABLE_STATUSES = {
    ListingStatus.AVAILABLE,
    ListingStatus.INACTIVE,
}


def create_listing(
    *,
    owner,
    validated_data: dict[str, Any],
    uploaded_images: list[UploadedFile],
    request=None,
) -> Listing:
    """Create a listing and persist validated image uploads atomically."""
    if len(uploaded_images) > MAX_IMAGES_PER_LISTING:
        raise ValidationError(
            {"images": f"You can upload up to {MAX_IMAGES_PER_LISTING} images per listing."}
        )

    city = validated_data.get("city", "").strip()
    locality = validated_data.get("locality", "").strip()
    if not city and hasattr(owner, "profile"):
        city = owner.profile.city
    if not locality and hasattr(owner, "profile"):
        locality = owner.profile.locality

    if not city:
        raise ValidationError({"city": "Please specify your city or locality."})

    saved_storage_ids: list[str] = []
    try:
        with transaction.atomic():
            listing = Listing.objects.create(
                owner=owner,
                category=validated_data["category"],
                title=validated_data["title"].strip(),
                description=validated_data["description"].strip(),
                condition=validated_data["condition"],
                listing_type=validated_data["listing_type"],
                status=ListingStatus.AVAILABLE,
                city=city,
                locality=locality,
                latitude=validated_data.get("latitude"),
                longitude=validated_data.get("longitude"),
            )

            for index, file_obj in enumerate(uploaded_images):
                stored = save_listing_image(
                    listing_id=listing.id,
                    uploaded_file=file_obj,
                    request=request,
                )
                saved_storage_ids.append(stored.storage_id)
                ListingImage.objects.create(
                    listing=listing,
                    image_url=stored.url,
                    storage_id=stored.storage_id,
                    display_order=index,
                )
    except Exception:
        for storage_id in saved_storage_ids:
            delete_listing_image_file(storage_id)
        raise

    return (
        Listing.objects.select_related("owner__profile", "category")
        .prefetch_related("images")
        .get(pk=listing.pk)
    )


@transaction.atomic
def update_listing(*, listing: Listing, validated_data: dict[str, Any]) -> Listing:
    """Update owner-editable listing fields while protecting system-managed statuses."""
    if listing.status in {ListingStatus.RESERVED, ListingStatus.COMPLETED, ListingStatus.REMOVED}:
        raise ValidationError(
            {"status": f"Cannot edit a listing with status {listing.status}."}
        )

    new_status = validated_data.get("status")
    if new_status is not None and new_status not in OWNER_EDITABLE_STATUSES:
        raise ValidationError(
            {"status": "Owners can only set listing status to AVAILABLE or INACTIVE."}
        )

    update_fields: list[str] = []
    for field, value in validated_data.items():
        if isinstance(value, str) and field in {"title", "description", "city", "locality"}:
            value = value.strip()
        setattr(listing, field, value)
        update_fields.append(field)

    if update_fields:
        listing.save(update_fields=[*update_fields, "updated_at"])

    return (
        Listing.objects.select_related("owner__profile", "category")
        .prefetch_related("images")
        .get(pk=listing.pk)
    )


def add_listing_images(
    *,
    listing: Listing,
    uploaded_images: list[UploadedFile],
    request=None,
) -> list[ListingImage]:
    """Attach additional validated photos to a listing owned by the caller."""
    if not uploaded_images:
        raise ValidationError({"images": "Please upload at least one image."})

    if listing.status in {ListingStatus.COMPLETED, ListingStatus.REMOVED}:
        raise ValidationError(
            {"detail": f"Cannot add images to a {listing.status} listing."}
        )

    existing_count = listing.images.count()
    if existing_count + len(uploaded_images) > MAX_IMAGES_PER_LISTING:
        remaining = max(0, MAX_IMAGES_PER_LISTING - existing_count)
        raise ValidationError(
            {
                "images": (
                    f"Maximum {MAX_IMAGES_PER_LISTING} images per listing "
                    f"({remaining} slot(s) remaining)."
                )
            }
        )

    saved_storage_ids: list[str] = []
    created_images: list[ListingImage] = []
    try:
        with transaction.atomic():
            start_order = existing_count
            for offset, file_obj in enumerate(uploaded_images):
                stored = save_listing_image(
                    listing_id=listing.id,
                    uploaded_file=file_obj,
                    request=request,
                )
                saved_storage_ids.append(stored.storage_id)
                created_images.append(
                    ListingImage.objects.create(
                        listing=listing,
                        image_url=stored.url,
                        storage_id=stored.storage_id,
                        display_order=start_order + offset,
                    )
                )
    except Exception:
        for storage_id in saved_storage_ids:
            delete_listing_image_file(storage_id)
        raise

    return created_images


@transaction.atomic
def remove_listing_image(*, listing: Listing, image: ListingImage) -> None:
    """Remove an image record and its underlying stored file."""
    if listing.status in {ListingStatus.COMPLETED, ListingStatus.REMOVED}:
        raise ValidationError(
            {"detail": f"Cannot modify images on a {listing.status} listing."}
        )
    storage_id = image.storage_id
    image.delete()
    if storage_id:
        transaction.on_commit(lambda sid=storage_id: delete_listing_image_file(sid))


@transaction.atomic
def soft_remove_listing(*, listing: Listing) -> None:
    """Soft-remove a listing to preserve future exchange history."""
    if listing.status == ListingStatus.RESERVED:
        raise ValidationError(
            {"detail": "Cannot remove a listing that is currently reserved for an exchange."}
        )
    if listing.status == ListingStatus.REMOVED:
        return
    listing.status = ListingStatus.REMOVED
    listing.save(update_fields=["status", "updated_at"])
