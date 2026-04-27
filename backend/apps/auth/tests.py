from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .serializers import RegisterSerializer

User = get_user_model()


class AuthSmokeTest(APITestCase):
    def test_register_and_token_issue_flow(self):
        register_response = self.client.post(
            "/api/auth/register/",
            {
                "username": "records.user",
                "email": "records@example.com",
                "first_name": "Records",
                "last_name": "Officer",
                "password": "StrongPass123!",
                "role": "Health Records Officer",
            },
            format="json",
        )

        self.assertEqual(register_response.status_code, 201)

        token_response = self.client.post(
            "/api/auth/token/",
            {
                "username": "records.user",
                "password": "StrongPass123!",
            },
            format="json",
        )

        self.assertEqual(token_response.status_code, 200)
        self.assertIn("access", token_response.data)
        self.assertIn("refresh", token_response.data)

    def test_register_blocks_second_hospital_admin(self):
        User.objects.create_user(
            username="city-admin",
            email="city-admin@example.com",
            password="StrongPass123!",
            role="Administrator",
            hospital_level="Level 5",
            hospital_name="City Hospital",
        )

        register_response = self.client.post(
            "/api/auth/register/",
            {
                "username": "city-admin-2",
                "email": "city-admin-2@example.com",
                "first_name": "Grace",
                "last_name": "Hopper",
                "password": "StrongPass123!",
                "role": "Administrator",
                "staff_id": "ADM002",
                "id_number": "98765432",
                "phone": "+254700000020",
                "hospital_level": "Level 5",
                "hospital_name": "City Hospital",
                "otp_verified": True,
            },
            format="json",
        )

        self.assertEqual(register_response.status_code, 400)
        self.assertEqual(
            register_response.data["role"][0],
            "This hospital already has an administrator account.",
        )

    def test_register_serializer_logs_field_validation_errors(self):
        serializer = RegisterSerializer(
            data={
                "password": "StrongPass123!",
                "role": "Administrator",
                "staff_id": "ADM100",
            }
        )

        with self.assertLogs("apps.auth.serializers", level="ERROR") as captured_logs:
            self.assertFalse(serializer.is_valid())

        self.assertEqual(
            serializer.errors["hospital_name"][0],
            "Hospital name is required for administrator registration.",
        )
        self.assertIn("hospital_name", "\n".join(captured_logs.output))
