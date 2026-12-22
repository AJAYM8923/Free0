"""API views for listings and listing images."""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import filters, generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.moderation.services import get_blocked_user_ids_for

from .filters import ListingFilter
from .geo import filter_and_annotate_nearby
from .models import Listing, ListingImage, ListingStatus
from .permissions import IsListingOwnerOrReadOnly
from .serializers import (
    ListingCreateSerializer,
    ListingImageSerializer,
    ListingReadSerializer,
    ListingUpdateSerializer,
    NearbyQuerySerializer,
)
from .services import (
    add_listing_images,
    create_listing,
    remove_listing_image,
    soft_remove_listing,
    update_listing,
)


def _base_listing_queryset():
    return Listing.objects.select_related("owner__profile", "category").prefetch_related(
        "images"
    )


class ListingListCreateView(generics.ListCreateAPIView):
    """List/search/filter available items or create a new swap/giveaway listing."""

    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_class = ListingFilter
    search_fields = ["title", "description", "city", "locality"]
    ordering_fields = ["created_at", "title"]
    ordering = ["-created_at"]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ListingCreateSerializer
        return ListingReadSerializer

    def get_queryset(self):
        qs = _base_listing_queryset().filter(
            status=ListingStatus.AVAILABLE,
            owner__is_active=True,
        )
        blocked_ids = get_blocked_user_ids_for(self.request.user)
        if blocked_ids:
            qs = qs.exclude(owner_id__in=blocked_ids)
        return qs

    @extend_schema(
        tags=["Listings"],
        summary="List, search, and filter available listings",
        responses={200: ListingReadSerializer(many=True)},
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=["Listings"],
        summary="Create a new listing",
        request=ListingCreateSerializer,
        responses={201: ListingReadSerializer},
    )
    def post(self, request: Request, *args, **kwargs) -> Response:
        serializer = ListingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded_images = request.FILES.getlist("images")
        listing = create_listing(
            owner=request.user,
            validated_data=serializer.validated_data,
            uploaded_images=uploaded_images,
            request=request,
        )
        output = ListingReadSerializer(listing, context={"request": request})
        return Response(output.data, status=status.HTTP_201_CREATED)


class NearbyListingsView(generics.ListAPIView):
    """Return available listings within a radius sorted by approximate distance."""

    serializer_class = ListingReadSerializer
    permission_classes = [AllowAny]
    authentication_classes: list = []
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = ListingFilter
    search_fields = ["title", "description", "city", "locality"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Listing.objects.none()

        params = NearbyQuerySerializer(data=self.request.query_params)
        params.is_valid(raise_exception=True)
        qs = _base_listing_queryset().filter(
            status=ListingStatus.AVAILABLE,
            owner__is_active=True,
        )
        blocked_ids = get_blocked_user_ids_for(self.request.user)
        if blocked_ids:
            qs = qs.exclude(owner_id__in=blocked_ids)
        return filter_and_annotate_nearby(
            qs,
            latitude=params.validated_data["lat"],
            longitude=params.validated_data["lon"],
            radius_km=params.validated_data["radius_km"],
        )

    @extend_schema(
        tags=["Listings"],
        summary="Discover nearby listings",
        parameters=[
            OpenApiParameter("lat", float, required=True, description="Latitude (-90 to 90)"),
            OpenApiParameter("lon", float, required=True, description="Longitude (-180 to 180)"),
            OpenApiParameter(
                "radius_km",
                float,
                required=False,
                description="Search radius in km (0.5 to 500, default 25)",
            ),
        ],
        responses={200: ListingReadSerializer(many=True)},
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class MyListingsView(generics.ListAPIView):
    """Return the authenticated user's non-removed listings."""

    serializer_class = ListingReadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Listing.objects.none()
        queryset = (
            _base_listing_queryset()
            .filter(owner=self.request.user)
            .exclude(status=ListingStatus.REMOVED)
        )
        status_param = self.request.query_params.get("status")
        if status_param and status_param in ListingStatus.values:
            queryset = queryset.filter(status=status_param)
        return queryset

    @extend_schema(
        tags=["Listings"],
        summary="List my listings",
        responses={200: ListingReadSerializer(many=True)},
    )
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)


class ListingDetailView(APIView):
    """Retrieve, update, or soft-remove a single listing."""

    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [IsListingOwnerOrReadOnly]

    def _get_listing_for_read(self, request: Request, listing_id) -> Listing:
        qs = _base_listing_queryset().exclude(status=ListingStatus.REMOVED)
        if request.user.is_authenticated:
            qs = qs.filter(Q(status=ListingStatus.AVAILABLE, owner__is_active=True) | Q(owner=request.user))
        else:
            qs = qs.filter(status=ListingStatus.AVAILABLE, owner__is_active=True)
        return get_object_or_404(qs, pk=listing_id)

    def _get_listing_for_write(self, request: Request, listing_id) -> Listing:
        listing = get_object_or_404(
            _base_listing_queryset().exclude(status=ListingStatus.REMOVED),
            pk=listing_id,
        )
        self.check_object_permissions(request, listing)
        return listing

    @extend_schema(
        tags=["Listings"],
        summary="Get listing details",
        responses={200: ListingReadSerializer},
    )
    def get(self, request: Request, listing_id) -> Response:
        listing = self._get_listing_for_read(request, listing_id)
        return Response(ListingReadSerializer(listing).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Listings"],
        summary="Update own listing",
        request=ListingUpdateSerializer,
        responses={200: ListingReadSerializer},
    )
    def patch(self, request: Request, listing_id) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        listing = self._get_listing_for_write(request, listing_id)
        serializer = ListingUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = update_listing(listing=listing, validated_data=serializer.validated_data)
        return Response(ListingReadSerializer(updated).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Listings"],
        summary="Remove own listing (soft delete)",
        responses={200: None},
    )
    def delete(self, request: Request, listing_id) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        listing = self._get_listing_for_write(request, listing_id)
        soft_remove_listing(listing=listing)
        return Response({"detail": "Listing removed."}, status=status.HTTP_200_OK)


class ListingImagesUploadView(APIView):
    """Upload additional photo(s) to an existing listing owned by the caller."""

    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated, IsListingOwnerOrReadOnly]

    @extend_schema(
        tags=["Listings"],
        summary="Upload listing image(s)",
        request={
            "multipart/form-data": {
                "type": "object",
                "properties": {
                    "images": {
                        "type": "array",
                        "items": {"type": "string", "format": "binary"},
                    }
                },
                "required": ["images"],
            }
        },
        responses={201: ListingImageSerializer(many=True)},
    )
    def post(self, request: Request, listing_id) -> Response:
        listing = get_object_or_404(
            Listing.objects.exclude(status=ListingStatus.REMOVED),
            pk=listing_id,
        )
        self.check_object_permissions(request, listing)
        uploaded_images = request.FILES.getlist("images")
        created = add_listing_images(
            listing=listing,
            uploaded_images=uploaded_images,
            request=request,
        )
        return Response(
            ListingImageSerializer(created, many=True).data,
            status=status.HTTP_201_CREATED,
        )


class ListingImageDeleteView(APIView):
    """Delete a single photo from a listing owned by the caller."""

    permission_classes = [IsAuthenticated, IsListingOwnerOrReadOnly]

    @extend_schema(
        tags=["Listings"],
        summary="Delete a listing image",
        responses={200: None},
    )
    def delete(self, request: Request, listing_id, image_id) -> Response:
        listing = get_object_or_404(
            Listing.objects.exclude(status=ListingStatus.REMOVED),
            pk=listing_id,
        )
        self.check_object_permissions(request, listing)
        image = get_object_or_404(ListingImage, pk=image_id, listing=listing)
        remove_listing_image(listing=listing, image=image)
        return Response({"detail": "Image deleted."}, status=status.HTTP_200_OK)
