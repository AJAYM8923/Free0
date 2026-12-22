"""Reusable throttle classes for sensitive endpoints."""
from rest_framework.throttling import AnonRateThrottle


class AuthRegisterThrottle(AnonRateThrottle):
    scope = "auth_register"


class AuthLoginThrottle(AnonRateThrottle):
    scope = "auth_login"


class AuthRefreshThrottle(AnonRateThrottle):
    scope = "auth_refresh"


class AuthPasswordResetThrottle(AnonRateThrottle):
    scope = "auth_password_reset"
