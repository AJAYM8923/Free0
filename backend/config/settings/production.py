"""Production Django settings for Free0 backend."""
from django.core.exceptions import ImproperlyConfigured

from common.sentry import init_sentry

from .base import *  # noqa: F401, F403

DEBUG = False

if not ALLOWED_HOSTS:  # noqa: F405
    raise ImproperlyConfigured("ALLOWED_HOSTS must be configured in production.")

if len(SECRET_KEY) < 50 or "replace-me" in SECRET_KEY:  # noqa: F405
    raise ImproperlyConfigured("A strong DJANGO_SECRET_KEY (50+ chars) must be set in production.")

# Persistent media storage (Cloudinary)
USE_CLOUDINARY = env.bool("USE_CLOUDINARY", default=True)  # noqa: F405
REQUIRE_CLOUDINARY = env.bool("REQUIRE_CLOUDINARY", default=True)  # noqa: F405
if REQUIRE_CLOUDINARY and not (
    CLOUDINARY_CLOUD_NAME and CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET  # noqa: F405
):
    raise ImproperlyConfigured(
        "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET "
        "must be configured in production when REQUIRE_CLOUDINARY=True."
    )

# Static files via WhiteNoise (compressed & hashed manifest)
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

# HTTPS & cookie security behind Render's TLS-terminating reverse proxy
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)  # noqa: F405
SECURE_REDIRECT_EXEMPT = [r"^api/v1/health/$"]
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=31536000)  # noqa: F405
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
X_FRAME_OPTIONS = "DENY"

# Sentry error monitoring (no-op if SENTRY_DSN is empty)
SENTRY_ENVIRONMENT = env("SENTRY_ENVIRONMENT", default="beta")  # noqa: F405
init_sentry(dsn=SENTRY_DSN, environment=SENTRY_ENVIRONMENT, release=APP_RELEASE)  # noqa: F405
