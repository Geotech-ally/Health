from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.models import User

from .models import HealthFacility, Referral
from .serializers import (
    DoctorSerializer,
    HealthFacilitySerializer,
    ReferralFeedbackSerializer,
    ReferralSerializer,
)


class DoctorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.filter(role="Doctor", is_active=True).order_by(
        "first_name", "last_name", "username"
    )
    serializer_class = DoctorSerializer
    permission_classes = [IsAuthenticated]


class HealthFacilityViewSet(viewsets.ModelViewSet):
    queryset = HealthFacility.objects.all().order_by("name")
    serializer_class = HealthFacilitySerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "facility_code"

    def get_queryset(self):
        if self.request.user.role == "Patient":
            return HealthFacility.objects.filter(is_active=True).order_by("name")
        return super().get_queryset()

    def _ensure_admin(self):
        if self.request.user.role != "Administrator":
            raise PermissionDenied("Only administrators can manage facilities.")

    def create(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        self._ensure_admin()
        return super().destroy(request, *args, **kwargs)


class ReferralViewSet(viewsets.ModelViewSet):
    queryset = Referral.objects.all().select_related(
        "patient",
        "referring_doctor",
        "received_by",
        "from_facility",
        "to_facility",
        "linked_record",
    )
    serializer_class = ReferralSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "referral_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return self.queryset.filter(patient__email=user.email)
        if user.role not in ["Doctor", "Health Records Officer", "Administrator"]:
            return Referral.objects.none()
        return self.queryset

    def create(self, request, *args, **kwargs):
        if request.user.role not in ["Doctor", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        if request.user.role not in ["Doctor", "Health Records Officer", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        if request.user.role not in ["Doctor", "Health Records Officer", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().partial_update(request, *args, **kwargs)

    def perform_create(self, serializer):
        if self.request.user.role == "Doctor" and "referring_doctor" not in serializer.validated_data:
            serializer.save(referring_doctor=self.request.user)
            return
        serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def accept(self, request, referral_no=None):
        if request.user.role not in ["Doctor", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)

        referral = self.get_object()
        referral.status = "Accepted"
        referral.received_by = request.user
        referral.accepted_at = timezone.now()
        referral.save(update_fields=["status", "received_by", "accepted_at", "updated_at"])
        return Response(self.get_serializer(referral).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def complete(self, request, referral_no=None):
        if request.user.role not in ["Doctor", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)

        referral = self.get_object()
        referral.status = "Completed"
        if not referral.received_by:
            referral.received_by = request.user
        if request.data.get("feedback_summary"):
            referral.feedback_summary = request.data["feedback_summary"]
        referral.completed_at = timezone.now()
        referral.save(
            update_fields=[
                "status",
                "received_by",
                "feedback_summary",
                "completed_at",
                "updated_at",
            ]
        )
        return Response(self.get_serializer(referral).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def add_feedback(self, request, referral_no=None):
        if request.user.role not in ["Doctor", "Administrator"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)

        referral = self.get_object()
        serializer = ReferralFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(referral=referral, author=request.user)
        refreshed_referral = self.get_queryset().get(pk=referral.pk)
        return Response(self.get_serializer(refreshed_referral).data, status=status.HTTP_201_CREATED)
