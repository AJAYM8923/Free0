"""Serializers for authentication and user profile endpoints."""
from decimal import Decimal

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Profile, User


class TokenPairSerializer(serializers.Serializer):
    """JWT access and refresh token pair."""

    access = serializers.CharField()
    refresh = serializers.CharField()


class MeSerializer(serializers.ModelSerializer):
    """Private account and profile payload returned for /users/me/."""

    display_name = serializers.CharField(source="profile.display_name", read_only=True)
    avatar_url = serializers.URLField(source="profile.avatar_url", read_only=True)
    avatar_storage_id = serializers.CharField(source="profile.avatar_storage_id", read_only=True)
    bio = serializers.CharField(source="profile.bio", read_only=True)
    city = serializers.CharField(source="profile.city", read_only=True)
    locality = serializers.CharField(source="profile.locality", read_only=True)
    latitude = serializers.DecimalField(
        source="profile.latitude",
        max_digits=9,
        decimal_places=6,
        allow_null=True,
        read_only=True,
    )
    longitude = serializers.DecimalField(
        source="profile.longitude",
        max_digits=9,
        decimal_places=6,
        allow_null=True,
        read_only=True,
    )
    average_rating = serializers.SerializerMethodField()
    completed_exchanges_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "email_verified",
            "date_joined",
            "display_name",
            "avatar_url",
            "avatar_storage_id",
            "bio",
            "city",
            "locality",
            "latitude",
            "longitude",
            "average_rating",
            "completed_exchanges_count",
        )
        read_only_fields = fields

    def get_average_rating(self, obj: User) -> float | None:
        from django.db.models import Avg

        from apps.reviews.models import Review

        avg = Review.objects.filter(reviewed_user=obj).aggregate(value=Avg("rating"))["value"]
        return round(float(avg), 1) if avg is not None else None

    def get_completed_exchanges_count(self, obj: User) -> int:
        from django.db.models import Q

        from apps.exchanges.models import ExchangeRequest, ExchangeStatus

        return ExchangeRequest.objects.filter(
            status=ExchangeStatus.COMPLETED,
        ).filter(Q(sender=obj) | Q(receiver=obj)).count()


class UpdateMeSerializer(serializers.ModelSerializer):
    """Editable profile fields for PATCH /users/me/.

    Avatar URLs and storage IDs are managed exclusively via /users/me/avatar/
    to prevent arbitrary URL or storage ID injection.
    """

    class Meta:
        model = Profile
        fields = (
            "display_name",
            "bio",
            "city",
            "locality",
            "latitude",
            "longitude",
        )

    def validate_display_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Display name must be at least 2 characters.")
        return cleaned

    def validate_bio(self, value: str) -> str:
        return value.strip()

    def validate_city(self, value: str) -> str:
        return value.strip()

    def validate_locality(self, value: str) -> str:
        return value.strip()

    def validate_latitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-90") <= value <= Decimal("90")):
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value: Decimal | None) -> Decimal | None:
        if value is not None and not (Decimal("-180") <= value <= Decimal("180")):
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value


class PublicUserSerializer(serializers.ModelSerializer):
    """Public profile view. Never exposes email or exact coordinates."""

    display_name = serializers.CharField(source="profile.display_name", read_only=True)
    avatar_url = serializers.URLField(source="profile.avatar_url", read_only=True)
    bio = serializers.CharField(source="profile.bio", read_only=True)
    city = serializers.CharField(source="profile.city", read_only=True)
    locality = serializers.CharField(source="profile.locality", read_only=True)
    average_rating = serializers.SerializerMethodField()
    completed_exchanges_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "display_name",
            "avatar_url",
            "bio",
            "city",
            "locality",
            "date_joined",
            "average_rating",
            "completed_exchanges_count",
        )
        read_only_fields = fields

    def get_average_rating(self, obj: User) -> float | None:
        from django.db.models import Avg

        from apps.reviews.models import Review

        avg = Review.objects.filter(reviewed_user=obj).aggregate(value=Avg("rating"))["value"]
        return round(float(avg), 1) if avg is not None else None

    def get_completed_exchanges_count(self, obj: User) -> int:
        from django.db.models import Q

        from apps.exchanges.models import ExchangeRequest, ExchangeStatus

        return ExchangeRequest.objects.filter(
            status=ExchangeStatus.COMPLETED,
        ).filter(Q(sender=obj) | Q(receiver=obj)).count()


class AuthResponseSerializer(serializers.Serializer):
    """Response schema returned after successful registration or login."""

    user = MeSerializer()
    tokens = TokenPairSerializer()


class DetailResponseSerializer(serializers.Serializer):
    """Simple message response schema."""

    detail = serializers.CharField()


class RegisterSerializer(serializers.Serializer):
    """Input serializer for user registration."""

    email = serializers.EmailField(max_length=254)
    display_name = serializers.CharField(min_length=2, max_length=100)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    password_confirm = serializers.CharField(write_only=True, max_length=128)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def validate_display_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Display name must be at least 2 characters.")
        return cleaned

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Passwords do not match."}
            )
        candidate = User(email=attrs["email"])
        validate_password(attrs["password"], user=candidate)
        return attrs


class LoginSerializer(serializers.Serializer):
    """Input serializer for email/password login."""

    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, max_length=128)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class LogoutSerializer(serializers.Serializer):
    """Input serializer for blacklisting a refresh token on logout."""

    refresh = serializers.CharField(write_only=True)


class PasswordResetRequestSerializer(serializers.Serializer):
    """Input serializer for requesting a password reset email."""

    email = serializers.EmailField(max_length=254)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Input serializer for confirming a password reset."""

    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    new_password_confirm = serializers.CharField(write_only=True, max_length=128)

    def validate(self, attrs):
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError(
                {"new_password_confirm": "Passwords do not match."}
            )
        validate_password(attrs["new_password"])
        return attrs


class DeleteAccountSerializer(serializers.Serializer):
    """Password confirmation required before deleting an account."""

    password = serializers.CharField(write_only=True, max_length=128)
