from rest_framework import serializers

from apps.patients.models import Patient
from apps.users.models import User

from .models import Drug, Prescription, PrescriptionItem


class DrugSerializer(serializers.ModelSerializer):
    class Meta:
        model = Drug
        fields = "__all__"


class PrescriptionItemSerializer(serializers.ModelSerializer):
    drug_name = serializers.CharField(source="drug.name", read_only=True)

    class Meta:
        model = PrescriptionItem
        fields = "__all__"


class PrescriptionSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    doctor_name = serializers.CharField(source="doctor.name", read_only=True)
    pharmacist_name = serializers.CharField(source="dispensed_by.name", read_only=True)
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
    )
    items = PrescriptionItemSerializer(many=True, read_only=True)

    class Meta:
        model = Prescription
        fields = [
            "rx_number",
            "patient",
            "patient_id",
            "patient_name",
            "doctor",
            "doctor_id",
            "doctor_name",
            "dispensed_by",
            "pharmacist_name",
            "status",
            "notes",
            "dispensed_at",
            "created_at",
            "items",
        ]
        read_only_fields = [
            "rx_number",
            "patient_name",
            "doctor_name",
            "pharmacist_name",
            "created_at",
            "items",
        ]
