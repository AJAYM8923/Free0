"""Business logic services for authentication and user accounts."""
import logging
from typing import Any

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.core.files.uploadedfile import UploadedFile
from django.core.mail import send_mail
from django.db import transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken

from apps.listings.media import delete_listing_image_file, save_avatar_image

from .models import Profile, User

logger = logging.getLogger(__name__)


class InvalidCredentialsError(Exception):
    """Raised when email/password authentication fails."""


def issue_tokens_for_user(user: User) -> dict[str, str]:
    """Issue a fresh JWT access and refresh token pair for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


@transaction.atomic
def register_user(
    *,
    email: str,
    password: str,
    display_name: str,
) -> tuple[User, dict[str, str]]:
    """Create a new user account, set its profile display name, and issue tokens."""
    normalized_email = email.strip().lower()
    if User.objects.filter(email__iexact=normalized_email).exists():
        raise ValidationError({"email": "An account with this email already exists."})

    user = User.objects.create_user(email=normalized_email, password=password)
    profile, _ = Profile.objects.get_or_create(user=user)
    profile.display_name = display_name.strip()
    profile.save(update_fields=["display_name", "updated_at"])

    # Reload with the updated profile so serializers don't read a stale cached relation.
    user = User.objects.select_related("profile").get(pk=user.pk)
    tokens = issue_tokens_for_user(user)
    return user, tokens


def authenticate_user(*, email: str, password: str, request: Any = None) -> tuple[User, dict[str, str]]:
    """Authenticate an active user by email and password and issue JWT tokens."""
    normalized_email = email.strip().lower()
    user = authenticate(request=request, username=normalized_email, password=password)
    if user is None or not user.is_active:
        raise InvalidCredentialsError("Invalid email or password.")

    # Ensure profile relation is loaded cleanly.
    user = User.objects.select_related("profile").get(pk=user.pk)
    tokens = issue_tokens_for_user(user)
    return user, tokens


def blacklist_refresh_token(refresh_token: str) -> None:
    """Blacklist a single refresh token during logout."""
    try:
        token = RefreshToken(refresh_token)
        token.blacklist()
    except TokenError as exc:
        raise ValidationError({"refresh": "Invalid or expired refresh token."}) from exc


def blacklist_all_user_tokens(user: User) -> None:
    """Blacklist every outstanding refresh token belonging to a user."""
    outstanding = OutstandingToken.objects.filter(user=user)
    for token in outstanding:
        BlacklistedToken.objects.get_or_create(token=token)


def request_password_reset(*, email: str) -> None:
    """Send a password reset token email when an active account exists.

    Always completes without raising for unknown emails to prevent enumeration.
    """
    normalized_email = email.strip().lower()
    user = User.objects.filter(email__iexact=normalized_email, is_active=True).first()
    if user is None:
        return

    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    subject = "Reset your Free0 password"
    message = (
        "Hello,\n\n"
        "You requested a password reset for your Free0 account.\n"
        "Use the verification code details below in the Free0 app to set a new password:\n\n"
        f"UID: {uid}\n"
        f"Token: {token}\n\n"
        "If you did not request this, you can safely ignore this email.\n\n"
        "— Free0 (Give. Get. Reuse.)"
    )
    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    logger.info("Password reset email dispatched for user_id=%s", user.id)


@transaction.atomic
def confirm_password_reset(*, uid: str, token: str, new_password: str) -> None:
    """Verify reset token, update password, and revoke all existing sessions."""
    try:
        user_id = force_str(urlsafe_base64_decode(uid))
        user = User.objects.get(pk=user_id, is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist) as exc:
        raise ValidationError({"token": "Invalid or expired reset link."}) from exc

    if not default_token_generator.check_token(user, token):
        raise ValidationError({"token": "Invalid or expired reset link."})

    user.set_password(new_password)
    user.save(update_fields=["password", "updated_at"])
    blacklist_all_user_tokens(user)
    logger.info("Password reset completed for user_id=%s", user.id)


@transaction.atomic
def update_user_profile(*, user: User, validated_data: dict[str, Any]) -> User:
    """Update editable Profile fields for the authenticated user."""
    profile, _ = Profile.objects.get_or_create(user=user)
    update_fields: list[str] = []
    for field, value in validated_data.items():
        setattr(profile, field, value)
        update_fields.append(field)

    if update_fields:
        profile.save(update_fields=[*update_fields, "updated_at"])

    return User.objects.select_related("profile").get(pk=user.pk)


def update_user_avatar(
    *,
    user: User,
    uploaded_file: UploadedFile | None,
    request: Any = None,
) -> User:
    """Validate, upload, and swap the authenticated user's profile picture.

    Uploads the new image before modifying the database so storage failures
    leave the existing avatar intact. Cleans up the previous image after commit.
    """
    if uploaded_file is None:
        raise ValidationError({"avatar": "Please select an image file to upload."})

    stored = save_avatar_image(
        user_id=user.id,
        uploaded_file=uploaded_file,
        request=request,
    )

    try:
        with transaction.atomic():
            profile, _ = Profile.objects.select_for_update().get_or_create(user=user)
            old_storage_id = profile.avatar_storage_id
            profile.avatar_url = stored.url
            profile.avatar_storage_id = stored.storage_id
            profile.save(update_fields=["avatar_url", "avatar_storage_id", "updated_at"])
            if old_storage_id and old_storage_id != stored.storage_id:
                transaction.on_commit(
                    lambda sid=old_storage_id: delete_listing_image_file(sid)
                )
    except Exception:
        delete_listing_image_file(stored.storage_id)
        raise

    return User.objects.select_related("profile").get(pk=user.pk)


@transaction.atomic
def delete_user_avatar(*, user: User) -> User:
    """Clear the authenticated user's profile picture and clean up stored media."""
    profile, _ = Profile.objects.select_for_update().get_or_create(user=user)
    old_storage_id = profile.avatar_storage_id
    if profile.avatar_url or profile.avatar_storage_id:
        profile.avatar_url = ""
        profile.avatar_storage_id = ""
        profile.save(update_fields=["avatar_url", "avatar_storage_id", "updated_at"])
        if old_storage_id:
            transaction.on_commit(
                lambda sid=old_storage_id: delete_listing_image_file(sid)
            )
    return User.objects.select_related("profile").get(pk=user.pk)


@transaction.atomic
def deactivate_and_anonymize_user(*, user: User, password: str) -> None:
    """Verify password, anonymize PII, deactivate account, and revoke all tokens.

    Preserves the User row so future exchange/review records remain consistent.
    """
    if not user.check_password(password):
        raise ValidationError({"password": "Incorrect password."})

    blacklist_all_user_tokens(user)

    user.email = f"deleted-{user.id}@deleted.local"
    user.is_active = False
    user.is_staff = False
    user.is_superuser = False
    user.email_verified = False
    user.set_unusable_password()
    user.save(
        update_fields=[
            "email",
            "is_active",
            "is_staff",
            "is_superuser",
            "email_verified",
            "password",
            "updated_at",
        ]
    )

    profile, _ = Profile.objects.get_or_create(user=user)
    old_avatar_storage_id = profile.avatar_storage_id
    profile.display_name = "Deleted user"
    profile.avatar_url = ""
    profile.avatar_storage_id = ""
    profile.bio = ""
    profile.city = ""
    profile.locality = ""
    profile.latitude = None
    profile.longitude = None
    profile.save(
        update_fields=[
            "display_name",
            "avatar_url",
            "avatar_storage_id",
            "bio",
            "city",
            "locality",
            "latitude",
            "longitude",
            "updated_at",
        ]
    )
    if old_avatar_storage_id:
        transaction.on_commit(
            lambda sid=old_avatar_storage_id: delete_listing_image_file(sid)
        )
    logger.info("User account deactivated and anonymized: user_id=%s", user.id)
