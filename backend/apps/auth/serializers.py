from rest_framework import serializers

from apps.users.models import User


class RegisterSerializer(serializers.ModelSerializer):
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

    def validate(self, attrs):
        password2 = attrs.pop("password2", None)
        if password2 and password2 != attrs["password"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        
        attrs.setdefault("username", attrs.get("email") or attrs.get("staff_id") or attrs.get("id_number") or "")
        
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
