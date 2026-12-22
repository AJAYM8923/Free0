"""WishList routes mounted at /api/v1/wishlists/."""
from django.urls import path

from .views import WishListDetailView, WishListListCreateView

urlpatterns = [
    path("", WishListListCreateView.as_view(), name="wishlists-list-create"),
    path("<uuid:wishlist_id>/", WishListDetailView.as_view(), name="wishlists-detail"),
]
