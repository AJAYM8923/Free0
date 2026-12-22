"""Category routes mounted at /api/v1/categories/."""
from django.urls import path

from .views import CategoryListView

urlpatterns = [
    path("", CategoryListView.as_view(), name="categories-list"),
]
