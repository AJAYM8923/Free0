"""Shared pagination classes for Free0 API."""
from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """Bounded page-number pagination for list endpoints."""

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50
