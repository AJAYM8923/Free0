"""API views for authentication and user profiles."""
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from common.throttles import (
    AuthLoginThrottle,
    AuthPasswordResetThrottle,
    AuthRefreshThrottle,
    AuthRegisterThrottle,
)

from .models import User
from .serializers import (
    AuthResponseSerializer,
    DeleteAccountSerializer,
    DetailResponseSerializer,
    LoginSerializer,
    LogoutSerializer,
    MeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    PublicUserSerializer,
    RegisterSerializer,
    UpdateMeSerializer,
)
from .services import (
    InvalidCredentialsError,
    authenticate_user,
    blacklist_refresh_token,
    confirm_password_reset,
    deactivate_and_anonymize_user,
    delete_user_avatar,
    register_user,
    request_password_reset,
    update_user_avatar,
    update_user_profile,
)


class RegisterView(APIView):
    """Register a new Free0 account and return JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [AuthRegisterThrottle]

    @extend_schema(
        tags=["Auth"],
        summary="Register a new account",
        request=RegisterSerializer,
        responses={201: AuthResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, tokens = register_user(
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
            display_name=serializer.validated_data["display_name"],
        )
        return Response(
            {"user": MeSerializer(user).data, "tokens": tokens},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """Authenticate an existing user and return JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [AuthLoginThrottle]

    @extend_schema(
        tags=["Auth"],
        summary="Log in with email and password",
        request=LoginSerializer,
        responses={200: AuthResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user, tokens = authenticate_user(
                email=serializer.validated_data["email"],
                password=serializer.validated_data["password"],
                request=request,
            )
        except InvalidCredentialsError:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(
            {"user": MeSerializer(user).data, "tokens": tokens},
            status=status.HTTP_200_OK,
        )


class ThrottledTokenRefreshView(TokenRefreshView):
    """Rotate JWT refresh token with rate limiting."""

    throttle_classes = [AuthRefreshThrottle]


class LogoutView(APIView):
    """Blacklist the supplied refresh token to log out the current session."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Auth"],
        summary="Log out and blacklist refresh token",
        request=LogoutSerializer,
        responses={200: DetailResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        blacklist_refresh_token(serializer.validated_data["refresh"])
        return Response(
            {"detail": "Logged out successfully."},
            status=status.HTTP_200_OK,
        )


class PasswordResetRequestView(APIView):
    """Request a password reset email without revealing account existence."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [AuthPasswordResetThrottle]

    @extend_schema(
        tags=["Auth"],
        summary="Request password reset",
        request=PasswordResetRequestSerializer,
        responses={200: DetailResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_password_reset(email=serializer.validated_data["email"])
        return Response(
            {
                "detail": (
                    "If an account exists with this email, "
                    "password reset instructions have been sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """Confirm a password reset using uid, token, and a new password."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [AuthPasswordResetThrottle]

    @extend_schema(
        tags=["Auth"],
        summary="Confirm password reset",
        request=PasswordResetConfirmSerializer,
        responses={200: DetailResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        confirm_password_reset(
            uid=serializer.validated_data["uid"],
            token=serializer.validated_data["token"],
            new_password=serializer.validated_data["new_password"],
        )
        return Response(
            {"detail": "Password has been reset successfully."},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    """Retrieve, update, or delete the authenticated user's account and profile."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Users"],
        summary="Get current user profile",
        responses={200: MeSerializer},
    )
    def get(self, request: Request) -> Response:
        user = User.objects.select_related("profile").get(pk=request.user.pk)
        return Response(MeSerializer(user).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Users"],
        summary="Update current user profile",
        request=UpdateMeSerializer,
        responses={200: MeSerializer},
    )
    def patch(self, request: Request) -> Response:
        serializer = UpdateMeSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_user = update_user_profile(
            user=request.user,
            validated_data=serializer.validated_data,
        )
        return Response(MeSerializer(updated_user).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Users"],
        summary="Delete (deactivate & anonymize) current account",
        request=DeleteAccountSerializer,
        responses={200: DetailResponseSerializer},
    )
    def delete(self, request: Request) -> Response:
        serializer = DeleteAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        deactivate_and_anonymize_user(
            user=request.user,
            password=serializer.validated_data["password"],
        )
        return Response(
            {"detail": "Your account has been deleted."},
            status=status.HTTP_200_OK,
        )


class MyAvatarView(APIView):
    """Upload, replace, or delete the authenticated user's profile picture."""

    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Users"],
        summary="Upload or replace profile picture",
        request={
            "multipart/form-data": {
                "type": "object",
                "properties": {
                    "avatar": {"type": "string", "format": "binary"},
                },
                "required": ["avatar"],
            }
        },
        responses={200: MeSerializer},
    )
    def post(self, request: Request) -> Response:
        uploaded = request.FILES.get("avatar")
        updated_user = update_user_avatar(
            user=request.user,
            uploaded_file=uploaded,
            request=request,
        )
        return Response(MeSerializer(updated_user).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Users"],
        summary="Remove profile picture",
        responses={200: MeSerializer},
    )
    def delete(self, request: Request) -> Response:
        updated_user = delete_user_avatar(user=request.user)
        return Response(MeSerializer(updated_user).data, status=status.HTTP_200_OK)


class PublicUserDetailView(APIView):
    """Retrieve public community profile details for an active user."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Users"],
        summary="Get public user profile",
        responses={200: PublicUserSerializer},
    )
    def get(self, request: Request, user_id) -> Response:
        user = get_object_or_404(
            User.objects.select_related("profile"),
            pk=user_id,
            is_active=True,
        )
        return Response(PublicUserSerializer(user).data, status=status.HTTP_200_OK)
