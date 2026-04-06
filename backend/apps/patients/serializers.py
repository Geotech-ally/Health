from rest_framework import serializers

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

    class Meta:
        model = MedicalRecord
        fields = "__all__"
        read_only_fields = ["visit_date", "patient_name", "doctor_name"]
