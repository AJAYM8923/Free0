"""Report routes mounted at /api/v1/reports/."""
from django.urls import path

from .views import ReportCreateView

urlpatterns = [
    path("", ReportCreateView.as_view(), name="reports-create"),
]
