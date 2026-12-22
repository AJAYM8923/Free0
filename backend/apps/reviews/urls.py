"""Review routes mounted at /api/v1/reviews/."""
from django.urls import path

from .views import ReviewCreateView

urlpatterns = [
    path("", ReviewCreateView.as_view(), name="reviews-create"),
]
