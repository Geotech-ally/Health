from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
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

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        email = validated_data.get("email")
        validated_data.setdefault("username", email or validated_data.get("staff_id") or "")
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
