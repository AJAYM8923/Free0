"""API views for in-app notifications."""
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer, UnreadCountSerializer


class NotificationListView(generics.ListAPIView):
    """List the authenticated user's notifications (newest first)."""

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notification.objects.none()
        return Notification.objects.filter(user=self.request.user)

    @extend_schema(
        tags=["Notifications"],
        summary="List my notifications",
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Notifications"],
        summary="Get unread notification count",
        responses={200: UnreadCountSerializer},
    )
    def get(self, request: Request) -> Response:
        count = Notification.objects.filter(
            user=request.user,
            is_read=False,
        ).count()
        return Response({"unread_count": count}, status=status.HTTP_200_OK)


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Notifications"],
        summary="Mark a notification as read",
        request=None,
        responses={200: NotificationSerializer},
    )
    def post(self, request: Request, notification_id) -> Response:
        notification = get_object_or_404(
            Notification,
            pk=notification_id,
            user=request.user,
        )
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notification).data, status=status.HTTP_200_OK)


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Notifications"],
        summary="Mark all notifications as read",
        request=None,
        responses={200: UnreadCountSerializer},
    )
    def post(self, request: Request) -> Response:
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"unread_count": 0}, status=status.HTTP_200_OK)
