from rest_framework import serializers

from apps.users.models import User

from .models import MedicalRecord, Patient


class PatientSerializer(serializers.ModelSerializer):
    age = serializers.IntegerField(read_only=True)

    class Meta:
        model = Patient
        fields = "__all__"
        read_only_fields = ["patient_no", "registered_by", "created_at", "updated_at", "age"]


class MedicalRecordSerializer(serializers.ModelSerializer):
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
    )

    class Meta:
        model = MedicalRecord
        fields = [
            "id",
            "patient",
            "patient_id",
            "patient_name",
            "doctor",
            "doctor_id",
            "doctor_name",
            "visit_date",
            "chief_complaint",
            "history",
            "examination",
            "diagnosis",
            "treatment_plan",
            "notes",
        ]
        read_only_fields = ["visit_date", "patient_name", "doctor_name"]
