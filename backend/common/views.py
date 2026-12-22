"""Shared views for Free0 backend."""
import logging

from django.db import DatabaseError, OperationalError, connection
from django.utils import timezone
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)


class HealthResponseSerializer(serializers.Serializer):
    """Schema for the health-check API response."""

    status = serializers.ChoiceField(choices=["ok", "degraded"])
    service = serializers.CharField()
    version = serializers.CharField()
    database = serializers.ChoiceField(choices=["connected", "disconnected"])
    timestamp = serializers.DateTimeField()


class HealthCheckView(APIView):
    """Public health-check endpoint verifying API and PostgreSQL readiness."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(
        tags=["System"],
        summary="Health check",
        description="Returns API status and live PostgreSQL connectivity.",
        responses={
            200: HealthResponseSerializer,
            503: OpenApiResponse(
                response=HealthResponseSerializer,
                description="Database is unreachable.",
            ),
        },
    )
    def get(self, request: Request) -> Response:
        db_connected = self._check_database()
        payload = {
            "status": "ok" if db_connected else "degraded",
            "service": "Free0 API",
            "version": "v1",
            "database": "connected" if db_connected else "disconnected",
            "timestamp": timezone.now().isoformat(),
        }
        http_status = (
            status.HTTP_200_OK
            if db_connected
            else status.HTTP_503_SERVICE_UNAVAILABLE
        )
        return Response(payload, status=http_status)

    @staticmethod
    def _check_database() -> bool:
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            return True
        except (OperationalError, DatabaseError):
            logger.warning("Health check database probe failed.")
            return False
