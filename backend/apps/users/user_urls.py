"""User profile routes mounted at /api/v1/users/."""
from django.urls import path

from apps.reviews.views import UserReviewsListView

from .views import MeView, PublicUserDetailView

urlpatterns = [
    path("me/", MeView.as_view(), name="users-me"),
    path("<uuid:user_id>/", PublicUserDetailView.as_view(), name="users-detail"),
    path("<uuid:user_id>/reviews/", UserReviewsListView.as_view(), name="users-reviews"),
]
