"""API views for blocking users and submitting moderation reports."""
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.throttles import ModerationReportThrottle

from .models import BlockedUser
from .serializers import (
    BlockedUserSerializer,
    ReportCreateSerializer,
    ReportReadSerializer,
)
from .services import block_user, create_report, unblock_user


class BlockedUsersListView(generics.ListAPIView):
    """List users blocked by the authenticated caller."""

    serializer_class = BlockedUserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return BlockedUser.objects.none()
        return BlockedUser.objects.select_related("blocked_user__profile").filter(
            blocker=self.request.user
        )

    @extend_schema(tags=["Moderation"], summary="List users I have blocked")
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class UserBlockView(APIView):
    """Block or unblock another user."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Moderation"],
        summary="Block a user",
        request=None,
        responses={200: BlockedUserSerializer},
    )
    def post(self, request: Request, user_id) -> Response:
        record = block_user(blocker=request.user, target_user_id=user_id)
        record = BlockedUser.objects.select_related("blocked_user__profile").get(
            pk=record.pk
        )
        return Response(BlockedUserSerializer(record).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Moderation"],
        summary="Unblock a user",
        responses={200: None},
    )
    def delete(self, request: Request, user_id) -> Response:
        unblock_user(blocker=request.user, target_user_id=user_id)
        return Response({"detail": "User unblocked."}, status=status.HTTP_200_OK)


class ReportCreateView(APIView):
    """Submit a moderation report for a listing or user account."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ModerationReportThrottle]

    @extend_schema(
        tags=["Moderation"],
        summary="Report a listing or user",
        request=ReportCreateSerializer,
        responses={201: ReportReadSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = ReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = create_report(
            reporter=request.user,
            reported_user=serializer.validated_data.get("reported_user"),
            reported_listing=serializer.validated_data.get("reported_listing"),
            reason=serializer.validated_data["reason"],
            description=serializer.validated_data.get("description", ""),
        )
        return Response(ReportReadSerializer(report).data, status=status.HTTP_201_CREATED)
