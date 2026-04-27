from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import Invoice


class FinanceSmokeTest(APITestCase):
    def setUp(self):
        self.finance_user = get_user_model().objects.create_user(
            username="finance1",
            password="StrongPass123!",
            role="Finance Officer",
        )
        self.patient = Patient.objects.create(
            full_name="Daniel Kimani",
            date_of_birth="1987-01-11",
            gender="M",
            email="daniel@example.com",
        )
        self.invoice = Invoice.objects.create(
            patient=self.patient,
            total_amount=Decimal("2500.00"),
            issued_by=self.finance_user,
        )
        self.client.force_authenticate(self.finance_user)

    def test_payment_endpoint_updates_invoice_balance(self):
        response = self.client.post(
            "/api/payments/",
            {
                "invoice_id": self.invoice.invoice_no,
                "amount": "1000.00",
                "payment_method": "Cash",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.invoice.refresh_from_db()
        self.assertEqual(self.invoice.paid_amount, Decimal("1000.00"))
        self.assertEqual(self.invoice.balance, Decimal("1500.00"))
        self.assertEqual(self.invoice.status, "Partially Paid")
