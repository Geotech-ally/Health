from rest_framework import serializers

from apps.patients.models import MedicalRecord, Patient
from apps.users.models import User
from apps.users.serializers import UserSerializer

from .models import HealthFacility, Referral, ReferralFeedback


class DoctorSerializer(UserSerializer):
    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields


class HealthFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = HealthFacility
        fields = "__all__"
        read_only_fields = ["facility_code", "created_at", "updated_at"]


class ReferralFeedbackSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.name", read_only=True)
    facility_name = serializers.CharField(source="facility.name", read_only=True)
    facility_code = serializers.SlugRelatedField(
        source="facility",
        slug_field="facility_code",
        queryset=HealthFacility.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = ReferralFeedback
        fields = [
            "id",
            "referral",
            "author",
            "author_name",
            "facility",
            "facility_code",
            "facility_name",
            "outcome",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "referral", "author", "author_name", "facility_name", "created_at"]


class ReferralSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    referring_doctor_name = serializers.CharField(source="referring_doctor.name", read_only=True)
    received_by_name = serializers.CharField(source="received_by.name", read_only=True)
    from_facility_name = serializers.CharField(source="from_facility.name", read_only=True)
    from_facility_code = serializers.CharField(source="from_facility.facility_code", read_only=True)
    to_facility_name = serializers.CharField(source="to_facility.name", read_only=True)
    to_facility_code = serializers.CharField(source="to_facility.facility_code", read_only=True)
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
    from_facility_id = serializers.SlugRelatedField(
        source="from_facility",
        slug_field="facility_code",
        queryset=HealthFacility.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    to_facility_id = serializers.SlugRelatedField(
        source="to_facility",
        slug_field="facility_code",
        queryset=HealthFacility.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    linked_record_id = serializers.PrimaryKeyRelatedField(
        source="linked_record",
        queryset=MedicalRecord.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    feedbacks = ReferralFeedbackSerializer(many=True, read_only=True)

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
            "received_by",
            "received_by_name",
            "referring_facility",
            "receiving_facility",
            "from_facility",
            "from_facility_id",
            "from_facility_name",
            "from_facility_code",
            "to_facility",
            "to_facility_id",
            "to_facility_name",
            "to_facility_code",
            "linked_record",
            "linked_record_id",
            "receiving_department",
            "reason",
            "specialty_required",
            "priority",
            "status",
            "clinical_summary",
            "diagnosis",
            "patient_notes",
            "test_results",
            "supporting_documents",
            "notes",
            "feedback_summary",
            "accepted_at",
            "completed_at",
            "created_at",
            "updated_at",
            "feedbacks",
        ]
        read_only_fields = [
            "referral_no",
            "patient",
            "patient_name",
            "referring_doctor",
            "referring_doctor_name",
            "received_by",
            "received_by_name",
            "from_facility_name",
            "from_facility_code",
            "to_facility_name",
            "to_facility_code",
            "accepted_at",
            "completed_at",
            "created_at",
            "updated_at",
            "feedbacks",
        ]
