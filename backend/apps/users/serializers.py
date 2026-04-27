import logging

from rest_framework import serializers

from .models import User

logger = logging.getLogger(__name__)
SENSITIVE_FIELDS = {"password", "password2", "id_number", "phone", "parent_phone"}


def _redact_value(field_name, value):
    if field_name in SENSITIVE_FIELDS:
        return "***"
    if isinstance(value, list):
        return [_redact_value(field_name, item) for item in value]
    return value


def sanitize_validation_payload(data):
    if hasattr(data, "lists"):
        return {
            key: _redact_value(key, values if len(values) > 1 else values[0])
            for key, values in data.lists()
        }

    if isinstance(data, dict):
        return {key: _redact_value(key, value) for key, value in data.items()}

    return data


def resolve_username(attrs, instance=None):
    username = attrs.get("username")
    if username is None and instance is not None:
        username = instance.username
    username = (username or attrs.get("email") or attrs.get("staff_id") or attrs.get("id_number") or "").strip()

    if not username:
        raise serializers.ValidationError(
            {"username": "Provide a username, email, staff ID, or ID number."}
        )

    attrs["username"] = username
    return attrs


def validate_single_hospital_admin(attrs, instance=None):
    role = attrs.get("role", getattr(instance, "role", None))
    hospital_name = attrs.get("hospital_name", getattr(instance, "hospital_name", "")) or ""
    hospital_name = hospital_name.strip()

    if role != "Administrator":
        return attrs

    if not hospital_name:
        raise serializers.ValidationError(
            {"hospital_name": "Hospital name is required for administrator registration."}
        )

    attrs["hospital_name"] = hospital_name
    queryset = User.objects.filter(role="Administrator", hospital_name__iexact=hospital_name)
    if instance is not None and instance.pk:
        queryset = queryset.exclude(pk=instance.pk)

    if queryset.exists():
        raise serializers.ValidationError(
            {"role": "This hospital already has an administrator account."}
        )

    return attrs


class ValidationLoggingMixin:
    validation_logger = logger

    def is_valid(self, *, raise_exception=False):
        is_valid = super().is_valid(raise_exception=False)
        if not is_valid:
            self.validation_logger.error(
                "%s validation failed. Errors=%s Payload=%s",
                self.__class__.__name__,
                self.errors,
                sanitize_validation_payload(getattr(self, "initial_data", {})),
            )
            if raise_exception:
                raise serializers.ValidationError(self.errors)
        return is_valid


class UserSerializer(ValidationLoggingMixin, serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)
    status = serializers.CharField(read_only=True)
    dept = serializers.CharField(source="department", read_only=True)
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "name",
            "role",
            "staff_id",
            "department",
            "dept",
            "is_active",
            "status",
            "password",
        ]
        read_only_fields = ["id", "name", "status", "dept"]
        extra_kwargs = {
            "username": {"required": False, "allow_blank": True},
            "email": {"required": False, "allow_blank": True},
        }

    def validate(self, attrs):
        attrs = resolve_username(attrs, instance=self.instance)
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance
