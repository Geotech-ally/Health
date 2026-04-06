from rest_framework.routers import DefaultRouter

from .views import DoctorViewSet, ReferralViewSet


router = DefaultRouter()
router.register("doctors", DoctorViewSet, basename="doctors")
router.register("referrals", ReferralViewSet, basename="referrals")

urlpatterns = router.urls
