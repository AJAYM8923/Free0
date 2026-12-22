"""Image validation and storage adapter for listing photos and user avatars.

Supports:
- Cloudinary (persistent storage in hosted beta/production when USE_CLOUDINARY=True)
- Django default_storage (MEDIA_ROOT) for local development
"""
import logging
import os
import uuid
from dataclasses import dataclass

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import UploadedFile
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import APIException, ValidationError

logger = logging.getLogger(__name__)

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMAGES_PER_LISTING = 6
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
FORMAT_TO_EXT = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


class MediaUploadError(APIException):
    status_code = 502
    default_detail = "Image upload failed. Please try again."
    default_code = "media_upload_failed"


@dataclass(frozen=True)
class StoredImage:
    url: str
    storage_id: str


def _use_cloudinary() -> bool:
    return bool(getattr(settings, "USE_CLOUDINARY", False))


def _configure_cloudinary() -> None:
    import cloudinary

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def validate_uploaded_image(uploaded_file: UploadedFile, *, field_name: str = "images") -> str:
    """Validate extension, size, and actual image integrity; return canonical extension."""
    if uploaded_file.size is None or uploaded_file.size == 0:
        raise ValidationError({field_name: "Uploaded image file is empty."})

    if uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError(
            {
                field_name: (
                    f"Each image must be 5 MB or smaller "
                    f"(got {uploaded_file.size // 1024} KB)."
                )
            }
        )

    _, ext = os.path.splitext(uploaded_file.name or "")
    if ext.lower() not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            {field_name: "Only JPG, JPEG, PNG, and WEBP images are allowed."}
        )

    try:
        uploaded_file.seek(0)
        with Image.open(uploaded_file) as img:
            img_format = (img.format or "").upper()
            img.verify()
        uploaded_file.seek(0)
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ValidationError(
            {field_name: "Uploaded file is not a valid image."}
        ) from exc

    canonical_ext = FORMAT_TO_EXT.get(img_format)
    if not canonical_ext:
        raise ValidationError(
            {field_name: "Only JPEG, PNG, and WEBP image formats are supported."}
        )
    return canonical_ext


def _upload_to_cloudinary(
    *,
    uploaded_file: UploadedFile,
    folder: str,
    public_id_prefix: str,
    transformation: list[dict] | None = None,
) -> StoredImage:
    try:
        import cloudinary.uploader

        _configure_cloudinary()
        uploaded_file.seek(0)
        public_id = f"{folder}/{public_id_prefix}_{uuid.uuid4().hex}"
        options = {
            "public_id": public_id,
            "resource_type": "image",
            "overwrite": False,
            "unique_filename": False,
            "quality": "auto",
            "fetch_format": "auto",
        }
        if transformation:
            options["transformation"] = transformation

        result = cloudinary.uploader.upload(uploaded_file, **options)
        secure_url = result.get("secure_url")
        returned_id = result.get("public_id")
        if not secure_url or not returned_id:
            raise MediaUploadError("Image storage did not return a valid URL.")
        return StoredImage(url=secure_url, storage_id=returned_id)
    except MediaUploadError:
        raise
    except Exception as exc:
        logger.error("Cloudinary upload failed (%s).", exc.__class__.__name__)
        raise MediaUploadError("Image upload failed. Please try again.") from exc


def save_listing_image(
    *,
    listing_id: uuid.UUID,
    uploaded_file: UploadedFile,
    request=None,
) -> StoredImage:
    """Validate and persist a listing image, returning its public URL and storage ID."""
    canonical_ext = validate_uploaded_image(uploaded_file, field_name="images")
    if _use_cloudinary():
        return _upload_to_cloudinary(
            uploaded_file=uploaded_file,
            folder=f"free0/listings/{listing_id}",
            public_id_prefix="item",
            transformation=[{"width": 1280, "height": 1280, "crop": "limit"}],
        )

    storage_id = f"listings/{listing_id}/{uuid.uuid4().hex}{canonical_ext}"
    saved_path = default_storage.save(storage_id, uploaded_file)
    url = default_storage.url(saved_path)
    if request is not None and url.startswith("/"):
        url = request.build_absolute_uri(url)
    return StoredImage(url=url, storage_id=saved_path)


def save_avatar_image(
    *,
    user_id: uuid.UUID,
    uploaded_file: UploadedFile,
    request=None,
) -> StoredImage:
    """Validate and persist a profile picture (compressed square crop on Cloudinary)."""
    canonical_ext = validate_uploaded_image(uploaded_file, field_name="avatar")
    if _use_cloudinary():
        return _upload_to_cloudinary(
            uploaded_file=uploaded_file,
            folder=f"free0/avatars/{user_id}",
            public_id_prefix="avatar",
            transformation=[
                {"width": 512, "height": 512, "crop": "fill", "gravity": "face"}
            ],
        )

    storage_id = f"avatars/{user_id}/{uuid.uuid4().hex}{canonical_ext}"
    saved_path = default_storage.save(storage_id, uploaded_file)
    url = default_storage.url(saved_path)
    if request is not None and url.startswith("/"):
        url = request.build_absolute_uri(url)
    return StoredImage(url=url, storage_id=saved_path)


def delete_listing_image_file(storage_id: str) -> None:
    """Best-effort cleanup of a stored listing or avatar image."""
    if not storage_id:
        return
    if storage_id.startswith("free0/") or _use_cloudinary():
        try:
            import cloudinary.uploader

            _configure_cloudinary()
            cloudinary.uploader.destroy(storage_id, resource_type="image", invalidate=True)
            return
        except Exception as exc:
            logger.warning("Cloudinary delete failed (%s).", exc.__class__.__name__)
            return
    if default_storage.exists(storage_id):
        default_storage.delete(storage_id)
