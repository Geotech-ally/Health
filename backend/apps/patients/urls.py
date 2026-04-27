from rest_framework.routers import DefaultRouter

from .views import MedicalRecordViewSet, PatientViewSet


router = DefaultRouter()
router.register("patients", PatientViewSet, basename="patients")
router.register("medical-records", MedicalRecordViewSet, basename="medical-records")

urlpatterns = router.urls
