from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Appointment
from .serializers import AppointmentSerializer


class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all().order_by("-scheduled_at")
    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "appointment_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return Appointment.objects.filter(patient__email=user.email)
        if user.role not in [
            "Health Records Officer",
            "Patient",
            "Doctor",
            "Nurse",
            "Administrator",
        ]:
            return Appointment.objects.none()
        return super().get_queryset()

    def create(self, request, *args, **kwargs):
        if request.user.role not in ["Health Records Officer", "Patient", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(booked_by=self.request.user)
