"""API views for community wish lists."""
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import filters, generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import WishList
from .serializers import WishListReadSerializer, WishListWriteSerializer


class WishListListCreateView(generics.ListCreateAPIView):
    """Browse active wish lists or create a new wanted-item post."""

    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "description"]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return WishListWriteSerializer
        return WishListReadSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return WishList.objects.none()
        qs = WishList.objects.select_related("user__profile", "category").filter(
            user__is_active=True
        )
        mine = self.request.query_params.get("mine")
        if mine == "true" and self.request.user.is_authenticated:
            qs = qs.filter(user=self.request.user)
        else:
            qs = qs.filter(is_active=True)

        category_id = self.request.query_params.get("category")
        if category_id:
            qs = qs.filter(category_id=category_id)
        return qs

    @extend_schema(tags=["WishLists"], summary="List community wish lists")
    def get(self, request: Request, *args, **kwargs) -> Response:
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=["WishLists"],
        summary="Create a wish list item",
        request=WishListWriteSerializer,
        responses={201: WishListReadSerializer},
    )
    def post(self, request: Request, *args, **kwargs) -> Response:
        serializer = WishListWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        wish = WishList.objects.create(user=request.user, **serializer.validated_data)
        wish = WishList.objects.select_related("user__profile", "category").get(pk=wish.pk)
        return Response(WishListReadSerializer(wish).data, status=status.HTTP_201_CREATED)


class WishListDetailView(APIView):
    """Update or delete an owned wish list item."""

    permission_classes = [IsAuthenticated]

    def _get_owned(self, request: Request, wishlist_id) -> WishList:
        wish = get_object_or_404(
            WishList.objects.select_related("user__profile", "category"),
            pk=wishlist_id,
        )
        if wish.user_id != request.user.id:
            raise PermissionDenied("You can only modify your own wish list items.")
        return wish

    @extend_schema(
        tags=["WishLists"],
        summary="Update own wish list item",
        request=WishListWriteSerializer,
        responses={200: WishListReadSerializer},
    )
    def patch(self, request: Request, wishlist_id) -> Response:
        wish = self._get_owned(request, wishlist_id)
        serializer = WishListWriteSerializer(wish, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(WishListReadSerializer(wish).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["WishLists"],
        summary="Delete own wish list item",
        responses={200: None},
    )
    def delete(self, request: Request, wishlist_id) -> Response:
        wish = self._get_owned(request, wishlist_id)
        wish.delete()
        return Response({"detail": "Wish list item deleted."}, status=status.HTTP_200_OK)
