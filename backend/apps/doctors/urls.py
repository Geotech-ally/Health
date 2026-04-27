from rest_framework.routers import DefaultRouter

from .views import DoctorViewSet, HealthFacilityViewSet, ReferralViewSet


router = DefaultRouter()
router.register("doctors", DoctorViewSet, basename="doctors")
router.register("facilities", HealthFacilityViewSet, basename="facilities")
router.register("referrals", ReferralViewSet, basename="referrals")

urlpatterns = router.urls
