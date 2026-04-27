import uuid

from django.conf import settings
from django.db import models


class Drug(models.Model):
    FORMS = [
        ("Tablet", "Tablet"),
        ("Capsule", "Capsule"),
        ("Syrup", "Syrup"),
        ("Injection", "Injection"),
        ("Cream", "Cream"),
        ("Drops", "Drops"),
        ("Inhaler", "Inhaler"),
    ]

    name = models.CharField(max_length=200, unique=True)
    generic_name = models.CharField(max_length=200, blank=True, null=True)
    category = models.CharField(max_length=100, blank=True, null=True)
    form = models.CharField(max_length=50, choices=FORMS, blank=True, null=True)
    strength = models.CharField(max_length=50, blank=True, null=True)
    stock = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=10)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)

    def __str__(self):
        return f"{self.name} ({self.strength or 'N/A'})"


class Prescription(models.Model):
    STATUSES = [
        ("Pending", "Pending"),
        ("Dispensed", "Dispensed"),
        ("Cancelled", "Cancelled"),
    ]

    rx_number = models.CharField(max_length=20, unique=True, blank=True)
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="prescriptions")
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="prescriptions",
    )
    dispensed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="dispensed_prescriptions",
    )
    status = models.CharField(max_length=20, choices=STATUSES, default="Pending")
    notes = models.TextField(blank=True, null=True)
    dispensed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.rx_number:
            self.rx_number = f"RX-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Rx {self.rx_number} - {self.patient.full_name}"


class PrescriptionItem(models.Model):
    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.CASCADE,
        related_name="items",
    )
    drug = models.ForeignKey(
        Drug,
        on_delete=models.CASCADE,
        related_name="prescription_items",
    )
    dosage = models.CharField(max_length=100)
    frequency = models.CharField(max_length=100)
    duration = models.CharField(max_length=50)
    quantity = models.IntegerField()
    instructions = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.drug.name} - {self.dosage}"
