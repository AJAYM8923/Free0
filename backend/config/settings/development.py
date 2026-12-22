"""Development Django settings for Free0 backend."""
from .base import *  # noqa: F401, F403

DEBUG = True

ALLOWED_HOSTS = env.list(  # noqa: F405
    "ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1", "0.0.0.0"],
)

# Enable browsable API renderer in local development alongside JSON.
REST_FRAMEWORK = {  # noqa: F405
    **REST_FRAMEWORK,  # noqa: F405
    "DEFAULT_RENDERER_CLASSES": (
        "rest_framework.renderers.JSONRenderer",
        "rest_framework.renderers.BrowsableAPIRenderer",
    ),
}

# Allow local Expo dev clients when CORS_ALLOWED_ORIGINS isn't explicitly restricted.
if not CORS_ALLOWED_ORIGINS:  # noqa: F405
    CORS_ALLOWED_ORIGIN_REGEXES = [
        r"^http://localhost(:\d+)?$",
        r"^http://127\.0\.0\.1(:\d+)?$",
        r"^http://192\.168\.\d+\.\d+(:\d+)?$",
        r"^http://10\.\d+\.\d+\.\d+(:\d+)?$",
    ]

EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
