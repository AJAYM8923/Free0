"""Tests for system health check and OpenAPI documentation endpoints."""
from unittest.mock import patch

import pytest
from django.db import OperationalError
from django.urls import reverse
from rest_framework.test import APIClient


def test_health_check_returns_200_when_database_connected():
    client = APIClient()
    with patch("common.views.HealthCheckView._check_database", return_value=True):
        response = client.get(reverse("health-check"))

    assert response.status_code == 200
    assert response.data["status"] == "ok"
    assert response.data["service"] == "Free0 API"
    assert response.data["version"] == "v1"
    assert response.data["database"] == "connected"
    assert "timestamp" in response.data


def test_health_check_returns_503_when_database_unavailable():
    client = APIClient()
    with patch("common.views.connection.cursor", side_effect=OperationalError("db down")):
        response = client.get(reverse("health-check"))

    assert response.status_code == 503
    assert response.data["status"] == "degraded"
    assert response.data["database"] == "disconnected"
    assert "db down" not in str(response.data)


def test_openapi_schema_and_swagger_docs_are_accessible():
    client = APIClient()
    schema_response = client.get(reverse("schema"))
    docs_response = client.get(reverse("swagger-ui"))

    assert schema_response.status_code == 200
    assert docs_response.status_code == 200
