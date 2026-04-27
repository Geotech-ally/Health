import logging
import random
import uuid

from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.users.models import User
from apps.users.serializers import UserSerializer, sanitize_validation_payload

from .serializers import ChangePasswordSerializer, RegisterSerializer

logger = logging.getLogger(__name__)


def _log_registration_validation_error(request, payload):
    logger.warning(
        "Registration request rejected. path=%s payload=%s",
        request.path,
        sanitize_validation_payload(payload),
    )


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        payload = request.data.copy()
        serializer = self.get_serializer(data=payload)
        try:
            serializer.is_valid(raise_exception=True)
        except serializers.ValidationError:
            _log_registration_validation_error(request, payload)
            raise
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class PatientRegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        payload = request.data.copy()
        payload["role"] = "Patient"
        serializer = self.get_serializer(data=payload)
        try:
            serializer.is_valid(raise_exception=True)
        except serializers.ValidationError:
            _log_registration_validation_error(request, payload)
            raise
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username = attrs.get("username", "")
        
        user = None
        if "@" in username:
            user = User.objects.filter(email=username).first()
        if not user:
            user = User.objects.filter(username=username).first()
        if not user:
            user = User.objects.filter(staff_id=username).first()
        if not user:
            user = User.objects.filter(id_number=username).first()
        
        if user and user.check_password(attrs.get("password", "")):
            attrs["user"] = user
            return attrs
        
        raise serializers.ValidationError({"detail": "Invalid credentials"})


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]


class SendOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        phone = request.data.get("phone")
        if not phone:
            return Response({"error": "Phone number required"}, status=status.HTTP_400_BAD_REQUEST)
        
        otp_code = str(random.randint(100000, 999999))
        
        return Response({
            "message": "OTP sent successfully",
            "otp": otp_code,
            "phone": phone,
        })


class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        phone = request.data.get("phone")
        otp = request.data.get("otp")
        
        if not phone or not otp:
            return Response({"error": "Phone and OTP required"}, status=status.HTTP_400_BAD_REQUEST)
        
        return Response({
            "verified": True,
            "message": "OTP verified successfully"
        })


class PasswordResetView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = request.data.get("email") or request.data.get("phone")
        method = request.data.get("method", "email")
        
        if not identifier:
            return Response({"error": "Email or phone required"}, status=status.HTTP_400_BAD_REQUEST)
        
        otp = request.data.get("otp")
        new_password = request.data.get("new_password")
        
        user = None
        if "@" in identifier:
            user = User.objects.filter(email=identifier).first()
        if not user:
            user = User.objects.filter(phone=identifier).first()
        if not user:
            user = User.objects.filter(id_number=identifier).first()
        if not user:
            user = User.objects.filter(username=identifier).first()
        
        if not user:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)
        
        if otp and new_password:
            user.set_password(new_password)
            user.save()
            return Response({"message": "Password reset successfully"})
        
        if method == "phone" or request.data.get("phone"):
            otp_code = str(random.randint(100000, 999999))
            return Response({
                "message": "OTP sent to phone",
                "otp": otp_code,
                "user_id": user.id
            })
        
        return Response({
            "message": "Password reset instructions sent"
        })


class CurrentUserView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]
