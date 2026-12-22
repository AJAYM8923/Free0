"""Root URL configuration for Free0 backend."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path("api/v1/", include("common.urls")),
    path("api/v1/auth/", include("apps.users.auth_urls")),
    path("api/v1/users/", include("apps.users.user_urls")),
    path("api/v1/categories/", include("apps.categories.urls")),
    path("api/v1/listings/", include("apps.listings.urls")),
    path("api/v1/exchanges/", include("apps.exchanges.urls")),
    path("api/v1/conversations/", include("apps.chats.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/wishlists/", include("apps.wishlists.urls")),
    path("api/v1/reviews/", include("apps.reviews.urls")),
    path("api/v1/reports/", include("apps.moderation.report_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
