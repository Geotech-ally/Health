import uuid
from decimal import Decimal

from django.conf import settings
from django.db import models


class Invoice(models.Model):
    INVOICE_STATUSES = [
        ("Draft", "Draft"),
        ("Issued", "Issued"),
        ("Paid", "Paid"),
        ("Partially Paid", "Partially Paid"),
        ("Overdue", "Overdue"),
        ("Cancelled", "Cancelled"),
    ]

    PAYMENT_METHODS = [
        ("Cash", "Cash"),
        ("M-Pesa", "M-Pesa"),
        ("Airtel Money", "Airtel Money"),
        ("Bank Transfer", "Bank Transfer"),
        ("Credit Card", "Credit Card"),
        ("Debit Card", "Debit Card"),
        ("NHIF", "NHIF"),
        ("Private Insurance", "Private Insurance"),
    ]

    invoice_no = models.CharField(max_length=20, unique=True, blank=True)
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="invoices")
    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="invoices",
    )
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    balance = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    status = models.CharField(max_length=20, choices=INVOICE_STATUSES, default="Draft")
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="issued_invoices",
    )
    issued_at = models.DateTimeField(blank=True, null=True)
    due_date = models.DateField(blank=True, null=True)
    preferred_payment_method = models.CharField(
        max_length=50,
        choices=PAYMENT_METHODS,
        blank=True,
        null=True,
    )
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.invoice_no:
            self.invoice_no = f"INV-{uuid.uuid4().hex[:8].upper()}"
        self.balance = max(self.total_amount - self.paid_amount, Decimal("0.00"))
        if self.balance <= Decimal("0.00") and self.total_amount > Decimal("0.00"):
            self.status = "Paid"
        elif self.paid_amount > Decimal("0.00"):
            self.status = "Partially Paid"
        elif self.total_amount > Decimal("0.00") and self.status == "Draft":
            self.status = "Issued"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.invoice_no


class Payment(models.Model):
    PAYMENT_METHODS = Invoice.PAYMENT_METHODS

    PAYMENT_STATUSES = [
        ("Pending", "Pending"),
        ("Completed", "Completed"),
        ("Failed", "Failed"),
        ("Refunded", "Refunded"),
    ]

    payment_no = models.CharField(max_length=20, unique=True, blank=True)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="payments")
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHODS)
    status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default="Completed")
    transaction_ref = models.CharField(max_length=255, blank=True, null=True)
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="received_payments",
    )
    payment_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.payment_no:
            self.payment_no = f"PAY-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.payment_no} - {self.amount}"
