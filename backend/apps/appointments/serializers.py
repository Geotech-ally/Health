from datetime import datetime

from django.utils import timezone
from rest_framework import serializers

from apps.patients.models import Patient
from apps.users.models import User

from .models import Appointment


class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    doctor_name = serializers.CharField(source="doctor.name", read_only=True)
    patient_id = serializers.SlugRelatedField(
        source="patient",
        slug_field="patient_no",
        queryset=Patient.objects.all(),
        write_only=True,
        required=False,
    )
    doctor_id = serializers.PrimaryKeyRelatedField(
        source="doctor",
        queryset=User.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    appointment_date = serializers.DateField(write_only=True, required=False)
    appointment_time = serializers.TimeField(write_only=True, required=False)
    appointment_type = serializers.CharField(write_only=True, required=False, allow_blank=True)
    scheduled_at = serializers.DateTimeField(required=False)

    class Meta:
        model = Appointment
        fields = [
            "appointment_no",
            "patient",
            "patient_id",
            "patient_name",
            "doctor",
            "doctor_id",
            "doctor_name",
            "scheduled_at",
            "appointment_date",
            "appointment_time",
            "reason",
            "appointment_type",
            "department",
            "status",
            "priority",
            "notes",
            "booked_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "appointment_no",
            "patient",
            "patient_name",
            "doctor",
            "doctor_name",
            "booked_by",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        appointment_date = attrs.pop("appointment_date", None)
        appointment_time = attrs.pop("appointment_time", None)
        appointment_type = attrs.pop("appointment_type", None)

        if appointment_type and not attrs.get("reason"):
            attrs["reason"] = appointment_type

        if appointment_date or appointment_time:
            if not appointment_date or not appointment_time:
                raise serializers.ValidationError(
                    "appointment_date and appointment_time must be provided together."
                )
            scheduled_at = datetime.combine(appointment_date, appointment_time)
            attrs["scheduled_at"] = (
                timezone.make_aware(scheduled_at) if timezone.is_naive(scheduled_at) else scheduled_at
            )

        if not attrs.get("scheduled_at") and self.instance is not None:
            attrs["scheduled_at"] = self.instance.scheduled_at

        if not attrs.get("scheduled_at"):
            raise serializers.ValidationError("scheduled_at is required.")

        return attrs
