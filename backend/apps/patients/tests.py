from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Patient


class PatientsSmokeTest(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="hro1",
            password="StrongPass123!",
            role="Health Records Officer",
        )
        self.client.force_authenticate(self.user)

    def test_patient_creation_assigns_registered_by_and_number(self):
        response = self.client.post(
            "/api/patients/",
            {
                "full_name": "Alice Wanjiku",
                "date_of_birth": "1990-05-01",
                "gender": "F",
                "phone": "+254700000001",
                "email": "alice@example.com",
                "current_condition": "Routine Review",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        patient = Patient.objects.get(email="alice@example.com")
        self.assertEqual(patient.registered_by, self.user)
        self.assertTrue(patient.patient_no.startswith("P-"))
