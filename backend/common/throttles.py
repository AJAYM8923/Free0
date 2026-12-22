"""Reusable throttle classes for sensitive endpoints."""
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class AuthRegisterThrottle(AnonRateThrottle):
    scope = "auth_register"


class AuthLoginThrottle(AnonRateThrottle):
    scope = "auth_login"


class AuthRefreshThrottle(AnonRateThrottle):
    scope = "auth_refresh"


class AuthPasswordResetThrottle(AnonRateThrottle):
    scope = "auth_password_reset"


class ModerationReportThrottle(UserRateThrottle):
    scope = "moderation_report"


class ExchangeCreateThrottle(UserRateThrottle):
    scope = "exchange_create"
