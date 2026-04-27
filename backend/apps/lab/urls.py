from rest_framework.routers import DefaultRouter

from .views import LabRequestViewSet, LabResultViewSet


router = DefaultRouter()
router.register("lab-requests", LabRequestViewSet, basename="lab-requests")
router.register("lab-results", LabResultViewSet, basename="lab-results")

urlpatterns = router.urls
