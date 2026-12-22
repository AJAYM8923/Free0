"""Image validation and storage adapter for listing photos.

Local dev stores files via Django's default_storage (MEDIA_ROOT).
In Phase 9, swap save_listing_image / delete_listing_image to Cloudinary.
"""
import os
import uuid
from dataclasses import dataclass

from django.core.files.storage import default_storage
from django.core.files.uploadedfile import UploadedFile
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMAGES_PER_LISTING = 6
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
FORMAT_TO_EXT = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


@dataclass(frozen=True)
class StoredImage:
    url: str
    storage_id: str


def validate_uploaded_image(uploaded_file: UploadedFile) -> str:
    """Validate extension, size, and actual image integrity; return canonical extension."""
    if uploaded_file.size is None or uploaded_file.size == 0:
        raise ValidationError({"images": "Uploaded image file is empty."})

    if uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError(
            {"images": f"Each image must be 5 MB or smaller (got {uploaded_file.size // 1024} KB)."}
        )

    _, ext = os.path.splitext(uploaded_file.name or "")
    ext_lower = ext.lower()
    if ext_lower not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            {"images": "Only JPG, JPEG, PNG, and WEBP images are allowed."}
        )

    try:
        uploaded_file.seek(0)
        with Image.open(uploaded_file) as img:
            img_format = (img.format or "").upper()
            img.verify()
        uploaded_file.seek(0)
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ValidationError(
            {"images": "Uploaded file is not a valid image."}
        ) from exc

    canonical_ext = FORMAT_TO_EXT.get(img_format)
    if not canonical_ext:
        raise ValidationError(
            {"images": "Only JPEG, PNG, and WEBP image formats are supported."}
        )
    return canonical_ext


def save_listing_image(
    *,
    listing_id: uuid.UUID,
    uploaded_file: UploadedFile,
    request=None,
) -> StoredImage:
    """Validate and persist a listing image, returning its public URL and storage ID."""
    canonical_ext = validate_uploaded_image(uploaded_file)
    storage_id = f"listings/{listing_id}/{uuid.uuid4().hex}{canonical_ext}"
    saved_path = default_storage.save(storage_id, uploaded_file)
    url = default_storage.url(saved_path)
    if request is not None and url.startswith("/"):
        url = request.build_absolute_uri(url)
    return StoredImage(url=url, storage_id=saved_path)


def delete_listing_image_file(storage_id: str) -> None:
    """Best-effort cleanup of a stored image file."""
    if not storage_id:
        return
    if default_storage.exists(storage_id):
        default_storage.delete(storage_id)
