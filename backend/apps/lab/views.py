from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated

from .models import LabRequest, LabResult
from .serializers import LabRequestSerializer, LabResultSerializer


class LabRequestViewSet(viewsets.ModelViewSet):
    queryset = LabRequest.objects.all().order_by("-created_at")
    serializer_class = LabRequestSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "lab_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return LabRequest.objects.filter(patient__email=user.email)
        if user.role not in ["Doctor", "Lab Technician", "Administrator"]:
            return LabRequest.objects.none()
        return super().get_queryset()

    def perform_create(self, serializer):
        if self.request.user.role == "Doctor" and "ordered_by" not in serializer.validated_data:
            serializer.save(ordered_by=self.request.user)
            return
        serializer.save()


class LabResultViewSet(viewsets.ModelViewSet):
    queryset = LabResult.objects.all().order_by("-recorded_at")
    serializer_class = LabResultSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return LabResult.objects.filter(lab_request__patient__email=user.email)
        if user.role not in ["Doctor", "Lab Technician", "Administrator"]:
            return LabResult.objects.none()
        return super().get_queryset()

    def perform_create(self, serializer):
        if self.request.user.role not in ["Lab Technician", "Administrator"]:
            raise PermissionDenied("Only lab staff can upload lab results.")
        if self.request.user.role == "Lab Technician" and "recorded_by" not in serializer.validated_data:
            serializer.save(recorded_by=self.request.user)
            return
        serializer.save()
