from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import Prescription


class PharmacySmokeTest(APITestCase):
    def setUp(self):
        self.doctor = get_user_model().objects.create_user(
            username="doctor-pharm",
            password="StrongPass123!",
            role="Doctor",
        )
        self.pharmacist = get_user_model().objects.create_user(
            username="pharm1",
            password="StrongPass123!",
            role="Pharmacist",
        )
        self.patient = Patient.objects.create(
            full_name="Naomi Achieng",
            date_of_birth="1992-03-17",
            gender="F",
            email="naomi@example.com",
        )
        self.prescription = Prescription.objects.create(
            patient=self.patient,
            doctor=self.doctor,
            notes="Take after meals",
        )
        self.client.force_authenticate(self.pharmacist)

    def test_dispense_action_marks_prescription_dispensed(self):
        response = self.client.post(
            f"/api/prescriptions/{self.prescription.rx_number}/dispense/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.prescription.refresh_from_db()
        self.assertEqual(self.prescription.status, "Dispensed")
        self.assertEqual(self.prescription.dispensed_by, self.pharmacist)
