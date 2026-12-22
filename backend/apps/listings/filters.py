"""django-filter FilterSet for listing discovery."""
import django_filters

from .models import ItemCondition, Listing, ListingType


class ListingFilter(django_filters.FilterSet):
    """Filter listings by category, type, condition, and city."""

    category = django_filters.UUIDFilter(field_name="category_id")
    category_slug = django_filters.CharFilter(
        field_name="category__slug",
        lookup_expr="iexact",
    )
    listing_type = django_filters.ChoiceFilter(choices=ListingType.choices)
    condition = django_filters.ChoiceFilter(choices=ItemCondition.choices)
    city = django_filters.CharFilter(field_name="city", lookup_expr="icontains")

    class Meta:
        model = Listing
        fields = ("category", "category_slug", "listing_type", "condition", "city")
