from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Drug, Prescription, PrescriptionItem
from .serializers import DrugSerializer, PrescriptionItemSerializer, PrescriptionSerializer


class DrugViewSet(viewsets.ModelViewSet):
    queryset = Drug.objects.all().order_by("name")
    serializer_class = DrugSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role not in ["Pharmacist", "Administrator"]:
            return Drug.objects.none()
        return super().get_queryset()


class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.all().order_by("-created_at")
    serializer_class = PrescriptionSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "rx_number"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return Prescription.objects.filter(patient__email=user.email)
        if user.role not in ["Doctor", "Pharmacist", "Administrator"]:
            return Prescription.objects.none()
        return super().get_queryset()

    def create(self, request, *args, **kwargs):
        if request.user.role not in ["Doctor", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        if self.request.user.role == "Doctor" and "doctor" not in serializer.validated_data:
            serializer.save(doctor=self.request.user)
            return
        serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def dispense(self, request, rx_number=None):
        prescription = self.get_object()
        if request.user.role not in ["Pharmacist", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=403)

        prescription.status = "Dispensed"
        prescription.dispensed_by = request.user
        prescription.dispensed_at = request.data.get("dispensed_at")
        prescription.save()
        return Response(PrescriptionSerializer(prescription).data)


class PrescriptionItemViewSet(viewsets.ModelViewSet):
    queryset = PrescriptionItem.objects.all().order_by("-id")
    serializer_class = PrescriptionItemSerializer
    permission_classes = [IsAuthenticated]
