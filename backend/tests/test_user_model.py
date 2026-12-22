"""Tests for Free0's custom email-based UUID User model."""
import uuid

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError

User = get_user_model()


def test_user_model_configuration():
    assert User.USERNAME_FIELD == "email"
    assert User.REQUIRED_FIELDS == []
    assert User._meta.db_table == "users_user"


@pytest.mark.django_db
def test_create_user_normalizes_email_and_uses_uuid():
    user = User.objects.create_user(
        email="  Test.User@Example.COM ",
        password="StrongPassword!123",
    )
    assert isinstance(user.id, uuid.UUID)
    assert user.email == "test.user@example.com"
    assert user.check_password("StrongPassword!123")
    assert user.is_active is True
    assert user.is_staff is False
    assert user.is_superuser is False
    assert user.email_verified is False


@pytest.mark.django_db
def test_create_superuser_sets_expected_flags():
    admin = User.objects.create_superuser(
        email="Admin@Free0.local",
        password="StrongAdminPassword!123",
    )
    assert admin.email == "admin@free0.local"
    assert admin.is_staff is True
    assert admin.is_superuser is True
    assert admin.email_verified is True


@pytest.mark.django_db
def test_email_is_case_insensitively_unique():
    User.objects.create_user(email="alice@example.com", password="Password!123")
    with pytest.raises(IntegrityError):
        User.objects.create_user(email="ALICE@example.com", password="Password!123")


def test_create_user_requires_email():
    with pytest.raises(ValueError, match="email"):
        User.objects.create_user(email="", password="Password!123")


def test_create_superuser_requires_password():
    with pytest.raises(ValueError, match="password"):
        User.objects.create_superuser(email="admin@example.com", password=None)
