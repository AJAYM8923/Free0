"""User profile routes mounted at /api/v1/users/."""
from django.urls import path

from apps.moderation.views import BlockedUsersListView, UserBlockView
from apps.reviews.views import UserReviewsListView

from .views import MeView, MyAvatarView, PublicUserDetailView

urlpatterns = [
    path("me/", MeView.as_view(), name="users-me"),
    path("me/avatar/", MyAvatarView.as_view(), name="users-me-avatar"),
    path("blocked/", BlockedUsersListView.as_view(), name="users-blocked"),
    path("<uuid:user_id>/", PublicUserDetailView.as_view(), name="users-detail"),
    path("<uuid:user_id>/reviews/", UserReviewsListView.as_view(), name="users-reviews"),
    path("<uuid:user_id>/block/", UserBlockView.as_view(), name="users-block"),
]
