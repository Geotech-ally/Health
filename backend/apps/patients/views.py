from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import MedicalRecord, Patient
from .serializers import MedicalRecordSerializer, PatientSerializer


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().order_by("-created_at")
    serializer_class = PatientSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "patient_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return Patient.objects.filter(email=user.email)
        return super().get_queryset()

    def perform_create(self, serializer):
        serializer.save(registered_by=self.request.user)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def mark_deceased(self, request, patient_no=None):
        if request.user.role != "Administrator":
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        patient = self.get_object()
        patient.status = "Deceased"
        patient.save(update_fields=["status"])
        return Response(PatientSerializer(patient).data)


class MedicalRecordViewSet(viewsets.ModelViewSet):
    queryset = MedicalRecord.objects.all().order_by("-visit_date")
    serializer_class = MedicalRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return MedicalRecord.objects.filter(patient__email=user.email)
        if user.role not in ["Doctor", "Health Records Officer", "Administrator"]:
            return MedicalRecord.objects.none()
        return super().get_queryset()

    def perform_create(self, serializer):
        if self.request.user.role == "Doctor" and "doctor" not in serializer.validated_data:
            serializer.save(doctor=self.request.user)
            return
        serializer.save()
