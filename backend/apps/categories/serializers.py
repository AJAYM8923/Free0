"""Serializers for Category endpoints."""
from rest_framework import serializers

from .models import Category


class CategorySerializer(serializers.ModelSerializer):
    """Public category representation."""

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "icon", "sort_order")
        read_only_fields = fields
