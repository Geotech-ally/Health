from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import Appointment


class AppointmentsSmokeTest(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="hro-booker",
            password="StrongPass123!",
            role="Health Records Officer",
        )
        self.patient = Patient.objects.create(
            full_name="Grace Achieng",
            date_of_birth="1995-09-10",
            gender="F",
            email="grace@example.com",
        )
        self.client.force_authenticate(self.user)

    def test_quick_book_payload_creates_appointment(self):
        response = self.client.post(
            "/api/appointments/",
            {
                "patient_id": self.patient.patient_no,
                "appointment_date": "2026-04-10",
                "appointment_time": "09:30:00",
                "reason": "Follow-up",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        appointment = Appointment.objects.get(patient=self.patient)
        self.assertEqual(appointment.booked_by, self.user)
        self.assertEqual(appointment.reason, "Follow-up")
        self.assertTrue(appointment.appointment_no.startswith("APT-"))
