from rest_framework.test import APITestCase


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
