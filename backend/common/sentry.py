"""Sentry initialization with strict PII and secret scrubbing for Free0 backend."""
from typing import Any

SENSITIVE_KEYS = {
    "authorization",
    "cookie",
    "set-cookie",
    "password",
    "password_confirm",
    "new_password",
    "new_password_confirm",
    "access",
    "refresh",
    "token",
    "email",
    "content",
    "latitude",
    "longitude",
    "x-api-key",
    "api-key",
    "secret",
}


def scrub_sensitive_data(value: Any) -> Any:
    """Recursively redact sensitive keys from Sentry event payloads."""
    if isinstance(value, dict):
        cleaned = {}
        for key, item in value.items():
            if str(key).lower() in SENSITIVE_KEYS:
                cleaned[key] = "[Filtered]"
            else:
                cleaned[key] = scrub_sensitive_data(item)
        return cleaned
    if isinstance(value, list):
        return [scrub_sensitive_data(item) for item in value]
    return value


def before_send_scrub(event: dict[str, Any], hint: dict[str, Any]) -> dict[str, Any] | None:
    """Remove PII, tokens, headers, emails, messages, and exact coordinates."""
    if "request" in event and isinstance(event["request"], dict):
        req = event["request"]
        if "headers" in req:
            req["headers"] = scrub_sensitive_data(req["headers"])
        if "data" in req:
            req["data"] = scrub_sensitive_data(req["data"])
        if "cookies" in req:
            req["cookies"] = "[Filtered]"
        if "query_string" in req:
            req["query_string"] = "[Filtered]"

    if "user" in event and isinstance(event["user"], dict):
        # Keep only opaque user ID; drop email/ip/username.
        user_id = event["user"].get("id")
        event["user"] = {"id": user_id} if user_id else {}

    if "extra" in event:
        event["extra"] = scrub_sensitive_data(event["extra"])

    return event


def init_sentry(*, dsn: str, environment: str, release: str) -> bool:
    """Initialize Sentry safely; returns False when disabled or unavailable."""
    if not dsn:
        return False
    try:
        import sentry_sdk
        from sentry_sdk.integrations.django import DjangoIntegration

        sentry_sdk.init(
            dsn=dsn,
            environment=environment,
            release=release,
            integrations=[DjangoIntegration()],
            send_default_pii=False,
            traces_sample_rate=0.0,
            profiles_sample_rate=0.0,
            before_send=before_send_scrub,
        )
        return True
    except Exception:
        # Monitoring must never crash application startup.
        return False
