"""API views for ratings and reviews."""
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewReadSerializer
from .services import create_review

User = get_user_model()


class ReviewCreateView(APIView):
    """Submit a rating and optional comment after a completed exchange."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Reviews"],
        summary="Submit a review for a completed exchange",
        request=ReviewCreateSerializer,
        responses={201: ReviewReadSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = create_review(
            reviewer=request.user,
            exchange_request_id=serializer.validated_data["exchange_request"],
            rating=serializer.validated_data["rating"],
            comment=serializer.validated_data.get("comment", ""),
        )
        return Response(ReviewReadSerializer(review).data, status=status.HTTP_201_CREATED)


class UserReviewsListView(generics.ListAPIView):
    """List reviews received by an active user."""

    serializer_class = ReviewReadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Review.objects.none()
        target = get_object_or_404(User, pk=self.kwargs["user_id"], is_active=True)
        return Review.objects.select_related("reviewer__profile").filter(reviewed_user=target)

    @extend_schema(tags=["Reviews"], summary="List reviews received by a user")
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)
