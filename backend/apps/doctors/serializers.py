from rest_framework import serializers

from apps.patients.models import Patient
from apps.users.models import User
from apps.users.serializers import UserSerializer

from .models import Referral


class DoctorSerializer(UserSerializer):
    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields


class ReferralSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    referring_doctor_name = serializers.CharField(source="referring_doctor.name", read_only=True)
    patient_id = serializers.SlugRelatedField(
        source="patient",
        slug_field="patient_no",
        queryset=Patient.objects.all(),
        write_only=True,
        required=False,
    )
    referring_doctor_id = serializers.PrimaryKeyRelatedField(
        source="referring_doctor",
        queryset=User.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Referral
        fields = [
            "referral_no",
            "patient",
            "patient_id",
            "patient_name",
            "referring_doctor",
            "referring_doctor_id",
            "referring_doctor_name",
            "referring_facility",
            "receiving_facility",
            "receiving_department",
            "reason",
            "priority",
            "status",
            "clinical_summary",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "referral_no",
            "patient",
            "patient_name",
            "referring_doctor",
            "referring_doctor_name",
            "created_at",
            "updated_at",
        ]
