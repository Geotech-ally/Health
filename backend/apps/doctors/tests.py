from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import Referral


class DoctorsSmokeTest(APITestCase):
    def setUp(self):
        self.doctor = get_user_model().objects.create_user(
            username="doctor1",
            password="StrongPass123!",
            role="Doctor",
        )
        self.patient = Patient.objects.create(
            full_name="Peter Otieno",
            date_of_birth="1988-02-14",
            gender="M",
            email="peter@example.com",
        )
        self.client.force_authenticate(self.doctor)

    def test_referral_creation_uses_logged_in_doctor(self):
        response = self.client.post(
            "/api/referrals/",
            {
                "patient_id": self.patient.patient_no,
                "receiving_facility": "County Referral Hospital",
                "reason": "Specialist review",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        referral = Referral.objects.get(patient=self.patient)
        self.assertEqual(referral.referring_doctor, self.doctor)
        self.assertTrue(referral.referral_no.startswith("REF-"))
