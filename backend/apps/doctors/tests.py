from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import HealthFacility, Referral


class DoctorsSmokeTest(APITestCase):
    def setUp(self):
        self.origin_doctor = get_user_model().objects.create_user(
            username="doctor-origin",
            password="StrongPass123!",
            role="Doctor",
        )
        self.receiving_doctor = get_user_model().objects.create_user(
            username="doctor-receiving",
            password="StrongPass123!",
            role="Doctor",
        )
        self.patient = Patient.objects.create(
            full_name="Peter Otieno",
            date_of_birth="1988-06-05",
            gender="M",
            email="peter@example.com",
        )
        self.origin_facility = HealthFacility.objects.create(
            name="Nairobi West Hospital",
            facility_type="Hospital",
            county="Nairobi",
            town="Nairobi",
        )
        self.receiving_facility = HealthFacility.objects.create(
            name="Kenya Cardiac Centre",
            facility_type="Referral Centre",
            county="Nairobi",
            town="Nairobi",
        )

    def test_referral_flow_tracks_acceptance_and_feedback(self):
        self.client.force_authenticate(self.origin_doctor)
        create_response = self.client.post(
            "/api/referrals/",
            {
                "patient_id": self.patient.patient_no,
                "from_facility_id": self.origin_facility.facility_code,
                "to_facility_id": self.receiving_facility.facility_code,
                "reason": "Requires specialist cardiology review",
                "diagnosis": "Suspected unstable angina",
                "patient_notes": "Episodes of chest pain during exertion.",
                "test_results": "ECG shows ST changes; troponin pending.",
                "supporting_documents": ["ECG printout", "Vitals chart"],
                "priority": "Urgent",
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        referral_no = create_response.data["referral_no"]

        referral = Referral.objects.get(referral_no=referral_no)
        self.assertEqual(referral.referring_doctor, self.origin_doctor)
        self.assertEqual(referral.status, "Pending")
        self.assertTrue(referral.referral_no.startswith("REF-"))

        self.client.force_authenticate(self.receiving_doctor)
        accept_response = self.client.post(f"/api/referrals/{referral_no}/accept/", {}, format="json")
        self.assertEqual(accept_response.status_code, 200)

        feedback_response = self.client.post(
            f"/api/referrals/{referral_no}/add_feedback/",
            {
                "facility_code": self.receiving_facility.facility_code,
                "outcome": "Specialist review completed",
                "notes": "Patient stabilised and follow-up should continue at the origin facility.",
            },
            format="json",
        )
        self.assertEqual(feedback_response.status_code, 201)

        complete_response = self.client.post(
            f"/api/referrals/{referral_no}/complete/",
            {
                "feedback_summary": "Cardiology review done, medication adjusted, return to referring doctor.",
            },
            format="json",
        )
        self.assertEqual(complete_response.status_code, 200)

        referral.refresh_from_db()
        self.assertEqual(referral.received_by, self.receiving_doctor)
        self.assertEqual(referral.status, "Completed")
        self.assertEqual(referral.feedbacks.count(), 1)
        self.assertIn("medication adjusted", referral.feedback_summary)
