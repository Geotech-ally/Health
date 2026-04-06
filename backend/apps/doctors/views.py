from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.users.models import User

from .models import Referral
from .serializers import DoctorSerializer, ReferralSerializer


class DoctorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.filter(role="Doctor", is_active=True).order_by(
        "first_name", "last_name", "username"
    )
    serializer_class = DoctorSerializer
    permission_classes = [IsAuthenticated]


class ReferralViewSet(viewsets.ModelViewSet):
    queryset = Referral.objects.all().order_by("-created_at")
    serializer_class = ReferralSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "referral_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return Referral.objects.filter(patient__email=user.email)
        if user.role not in ["Doctor", "Administrator"]:
            return Referral.objects.none()
        return super().get_queryset()

    def perform_create(self, serializer):
        if self.request.user.role == "Doctor" and "referring_doctor" not in serializer.validated_data:
            serializer.save(referring_doctor=self.request.user)
            return
        serializer.save()
