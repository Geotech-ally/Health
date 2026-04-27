import logging

from rest_framework import serializers

from apps.users.models import User
from apps.users.serializers import (
    ValidationLoggingMixin,
    resolve_username,
    validate_single_hospital_admin,
)

logger = logging.getLogger(__name__)


class RegisterSerializer(ValidationLoggingMixin, serializers.ModelSerializer):
    validation_logger = logger
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "first_name",
            "last_name",
            "password",
            "password2",
            "role",
            "staff_id",
            "department",
            "id_number",
            "phone",
            "parent_phone",
            "date_of_birth",
            "age",
            "hospital_level",
            "hospital_name",
            "otp_verified",
        ]
        extra_kwargs = {
            "username": {"required": False, "allow_blank": True},
            "email": {"required": False, "allow_blank": True},
        }

    def validate(self, attrs):
        password2 = attrs.pop("password2", None)
        if password2 and password2 != attrs["password"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})

        attrs = resolve_username(attrs, instance=self.instance)
        attrs = validate_single_hospital_admin(attrs, instance=self.instance)

        if attrs.get("role") == "Patient":
            age_val = attrs.get("age")
            attrs["is_minor"] = age_val is not None and age_val < 18 if age_val is not None else False

        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField()
    new_password = serializers.CharField(min_length=8)

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value
