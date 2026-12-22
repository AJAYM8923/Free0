"""API views for exchange requests and status transitions."""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from common.throttles import ExchangeCreateThrottle

from .models import ExchangeRequest, ExchangeStatus
from .serializers import (
    ExchangeCreateSerializer,
    ExchangeDisputeSerializer,
    ExchangeReadSerializer,
)
from .services import (
    accept_exchange_request,
    base_exchange_queryset,
    cancel_exchange_request,
    confirm_exchange_completion,
    create_exchange_request,
    dispute_exchange_request,
    reject_exchange_request,
)


class ExchangeListCreateView(generics.ListCreateAPIView):
    """List the caller's exchanges or create a new swap/giveaway request."""

    permission_classes = [IsAuthenticated]

    def get_throttles(self):
        if self.request.method == "POST":
            return [ExchangeCreateThrottle()]
        return super().get_throttles()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ExchangeCreateSerializer
        return ExchangeReadSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ExchangeRequest.objects.none()
        qs = base_exchange_queryset().filter(
            Q(sender=self.request.user) | Q(receiver=self.request.user)
        )
        status_param = self.request.query_params.get("status")
        if status_param and status_param in ExchangeStatus.values:
            qs = qs.filter(status=status_param)
        return qs

    @extend_schema(
        tags=["Exchanges"],
        summary="List my exchanges (sent and received)",
        responses={200: ExchangeReadSerializer(many=True)},
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=["Exchanges"],
        summary="Create a swap or giveaway request",
        request=ExchangeCreateSerializer,
        responses={201: ExchangeReadSerializer},
    )
    def post(self, request: Request, *args, **kwargs) -> Response:
        serializer = ExchangeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exchange = create_exchange_request(
            sender=request.user,
            requested_item_id=serializer.validated_data["requested_item"],
            offered_item_id=serializer.validated_data.get("offered_item"),
            message=serializer.validated_data.get("message", ""),
        )
        return Response(
            ExchangeReadSerializer(exchange).data,
            status=status.HTTP_201_CREATED,
        )


class SentExchangesListView(generics.ListAPIView):
    """List exchange requests sent by the caller."""

    serializer_class = ExchangeReadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ExchangeRequest.objects.none()
        qs = base_exchange_queryset().filter(sender=self.request.user)
        status_param = self.request.query_params.get("status")
        if status_param and status_param in ExchangeStatus.values:
            qs = qs.filter(status=status_param)
        return qs

    @extend_schema(tags=["Exchanges"], summary="List sent exchange requests")
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class ReceivedExchangesListView(generics.ListAPIView):
    """List exchange requests received by the caller."""

    serializer_class = ExchangeReadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ExchangeRequest.objects.none()
        qs = base_exchange_queryset().filter(receiver=self.request.user)
        status_param = self.request.query_params.get("status")
        if status_param and status_param in ExchangeStatus.values:
            qs = qs.filter(status=status_param)
        return qs

    @extend_schema(tags=["Exchanges"], summary="List received exchange requests")
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class ExchangeDetailView(APIView):
    """Retrieve a single exchange (participants only)."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Get exchange details",
        responses={200: ExchangeReadSerializer},
    )
    def get(self, request: Request, exchange_id) -> Response:
        exchange = get_object_or_404(base_exchange_queryset(), pk=exchange_id)
        if request.user.id not in (exchange.sender_id, exchange.receiver_id):
            raise PermissionDenied("You are not a participant in this exchange.")
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)


class ExchangeAcceptView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Accept a pending exchange request",
        request=None,
        responses={200: ExchangeReadSerializer},
    )
    def post(self, request: Request, exchange_id) -> Response:
        exchange = accept_exchange_request(exchange_id=exchange_id, actor=request.user)
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)


class ExchangeRejectView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Reject a pending exchange request",
        request=None,
        responses={200: ExchangeReadSerializer},
    )
    def post(self, request: Request, exchange_id) -> Response:
        exchange = reject_exchange_request(exchange_id=exchange_id, actor=request.user)
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)


class ExchangeCancelView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Cancel an exchange request",
        request=None,
        responses={200: ExchangeReadSerializer},
    )
    def post(self, request: Request, exchange_id) -> Response:
        exchange = cancel_exchange_request(exchange_id=exchange_id, actor=request.user)
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)


class ExchangeCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Confirm completion of an exchange",
        request=None,
        responses={200: ExchangeReadSerializer},
    )
    def post(self, request: Request, exchange_id) -> Response:
        exchange = confirm_exchange_completion(exchange_id=exchange_id, actor=request.user)
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)


class ExchangeDisputeView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Exchanges"],
        summary="Flag an accepted exchange as disputed",
        request=ExchangeDisputeSerializer,
        responses={200: ExchangeReadSerializer},
    )
    def post(self, request: Request, exchange_id) -> Response:
        serializer = ExchangeDisputeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exchange = dispute_exchange_request(
            exchange_id=exchange_id,
            actor=request.user,
            reason=serializer.validated_data.get("reason", ""),
        )
        return Response(ExchangeReadSerializer(exchange).data, status=status.HTTP_200_OK)
