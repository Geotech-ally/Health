from rest_framework import serializers

from apps.patients.models import Patient
from apps.users.models import User

from .models import LabRequest, LabResult


class LabRequestSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    ordered_by_name = serializers.CharField(source="ordered_by.name", read_only=True)
    patient_id = serializers.SlugRelatedField(
        source="patient",
        slug_field="patient_no",
        queryset=Patient.objects.all(),
        write_only=True,
        required=False,
    )
    ordered_by_id = serializers.PrimaryKeyRelatedField(
        source="ordered_by",
        queryset=User.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = LabRequest
        fields = "__all__"
        read_only_fields = [
            "lab_no",
            "patient",
            "patient_name",
            "ordered_by",
            "ordered_by_name",
            "created_at",
            "updated_at",
        ]


class LabResultSerializer(serializers.ModelSerializer):
    technician_name = serializers.CharField(source="recorded_by.name", read_only=True)

    class Meta:
        model = LabResult
        fields = "__all__"
        read_only_fields = ["recorded_at", "technician_name"]
