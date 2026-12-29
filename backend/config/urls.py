from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from config.health import HealthView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("allauth.headless.urls")),
    path("api/", include("apps.users.urls")),
    path("api/", include("apps.cities.urls")),
    path("api/", include("apps.places.urls")),
    path("api/", include("apps.photos.urls")),
    path("api/health/", HealthView.as_view(), name="health"),
]

if settings.DEBUG:
    urlpatterns += [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs/", SpectacularSwaggerView.as_view(), name="docs"),
        *static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT),
    ]
