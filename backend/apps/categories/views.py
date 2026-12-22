"""Views for Category endpoints."""
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import Category
from .serializers import CategorySerializer


@extend_schema(
    tags=["Categories"],
    summary="List active item categories",
)
class CategoryListView(generics.ListAPIView):
    """Return active item categories ordered for display."""

    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    authentication_classes: list = []
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(is_active=True).order_by("sort_order", "name")
