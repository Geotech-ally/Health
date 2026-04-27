from rest_framework.routers import DefaultRouter

from .views import DrugViewSet, PrescriptionItemViewSet, PrescriptionViewSet


router = DefaultRouter()
router.register("drugs", DrugViewSet, basename="drugs")
router.register("prescriptions", PrescriptionViewSet, basename="prescriptions")
router.register("prescription-items", PrescriptionItemViewSet, basename="prescription-items")

urlpatterns = router.urls
