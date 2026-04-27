from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import LabRequest


class LabSmokeTest(APITestCase):
    def setUp(self):
        self.doctor = get_user_model().objects.create_user(
            username="doctor-lab",
            password="StrongPass123!",
            role="Doctor",
        )
        self.patient = Patient.objects.create(
            full_name="Mary Njeri",
            date_of_birth="1991-07-23",
            gender="F",
            email="mary@example.com",
        )
        self.client.force_authenticate(self.doctor)

    def test_doctor_can_create_lab_request_without_explicit_ordered_by(self):
        response = self.client.post(
            "/api/lab-requests/",
            {
                "patient_id": self.patient.patient_no,
                "test_name": "Full Blood Count",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        lab_request = LabRequest.objects.get(patient=self.patient)
        self.assertEqual(lab_request.ordered_by, self.doctor)
        self.assertTrue(lab_request.lab_no.startswith("LAB-"))
