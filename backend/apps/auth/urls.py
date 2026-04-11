from django.urls import path

from .views import (
    ChangePasswordView,
    CurrentUserView,
    LoginView,
    PatientRegisterView,
    RefreshView,
    RegisterView,
    SendOTPView,
    VerifyOTPView,
    PasswordResetView,
)


urlpatterns = [
    path("token/", LoginView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", RefreshView.as_view(), name="token_refresh"),
    path("register/", RegisterView.as_view(), name="register"),
    path("register/patient/", PatientRegisterView.as_view(), name="register_patient"),
    path("send-otp/", SendOTPView.as_view(), name="send_otp"),
    path("verify-otp/", VerifyOTPView.as_view(), name="verify_otp"),
    path("password-reset/", PasswordResetView.as_view(), name="password_reset"),
    path("me/", CurrentUserView.as_view(), name="current_user"),
    path("change-password/", ChangePasswordView.as_view(), name="change_password"),
]
