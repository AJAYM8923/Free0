"""Listing routes mounted at /api/v1/listings/."""
from django.urls import path

from .views import (
    ListingDetailView,
    ListingImageDeleteView,
    ListingImagesUploadView,
    ListingListCreateView,
    MyListingsView,
    NearbyListingsView,
)

urlpatterns = [
    path("", ListingListCreateView.as_view(), name="listings-list-create"),
    path("nearby/", NearbyListingsView.as_view(), name="listings-nearby"),
    path("my/", MyListingsView.as_view(), name="listings-my"),
    path("<uuid:listing_id>/", ListingDetailView.as_view(), name="listings-detail"),
    path(
        "<uuid:listing_id>/images/",
        ListingImagesUploadView.as_view(),
        name="listings-images-upload",
    ),
    path(
        "<uuid:listing_id>/images/<uuid:image_id>/",
        ListingImageDeleteView.as_view(),
        name="listings-images-delete",
    ),
]
