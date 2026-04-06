from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    return JsonResponse(
        {
            "status": "ok",
            "service": "Health API",
            "version": "1.0",
        }
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health_check"),
    path("api/auth/", include("apps.auth.urls")),
    path("api/", include("apps.users.urls")),
    path("api/", include("apps.doctors.urls")),
    path("api/", include("apps.patients.urls")),
    path("api/", include("apps.appointments.urls")),
    path("api/", include("apps.finance.urls")),
    path("api/", include("apps.pharmacy.urls")),
    path("api/", include("apps.lab.urls")),
]
