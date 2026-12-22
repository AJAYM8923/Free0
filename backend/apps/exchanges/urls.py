"""Exchange routes mounted at /api/v1/exchanges/."""
from django.urls import path

from .views import (
    ExchangeAcceptView,
    ExchangeCancelView,
    ExchangeCompleteView,
    ExchangeDetailView,
    ExchangeDisputeView,
    ExchangeListCreateView,
    ExchangeRejectView,
    ReceivedExchangesListView,
    SentExchangesListView,
)

urlpatterns = [
    path("", ExchangeListCreateView.as_view(), name="exchanges-list-create"),
    path("sent/", SentExchangesListView.as_view(), name="exchanges-sent"),
    path("received/", ReceivedExchangesListView.as_view(), name="exchanges-received"),
    path("<uuid:exchange_id>/", ExchangeDetailView.as_view(), name="exchanges-detail"),
    path("<uuid:exchange_id>/accept/", ExchangeAcceptView.as_view(), name="exchanges-accept"),
    path("<uuid:exchange_id>/reject/", ExchangeRejectView.as_view(), name="exchanges-reject"),
    path("<uuid:exchange_id>/cancel/", ExchangeCancelView.as_view(), name="exchanges-cancel"),
    path("<uuid:exchange_id>/complete/", ExchangeCompleteView.as_view(), name="exchanges-complete"),
    path("<uuid:exchange_id>/dispute/", ExchangeDisputeView.as_view(), name="exchanges-dispute"),
]
