import uuid

from django.conf import settings
from django.db import models


class Referral(models.Model):
    PRIORITIES = [
        ("Routine", "Routine"),
        ("Urgent", "Urgent"),
        ("Emergency", "Emergency"),
    ]

    STATUSES = [
        ("Pending", "Pending"),
        ("Accepted", "Accepted"),
        ("In Transit", "In Transit"),
        ("Completed", "Completed"),
        ("Rejected", "Rejected"),
    ]

    referral_no = models.CharField(max_length=20, unique=True, blank=True)
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="referrals")
    referring_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="referrals",
    )
    referring_facility = models.CharField(max_length=200, blank=True, null=True)
    receiving_facility = models.CharField(max_length=200)
    receiving_department = models.CharField(max_length=100, blank=True, null=True)
    reason = models.TextField()
    priority = models.CharField(max_length=20, choices=PRIORITIES, default="Routine")
    status = models.CharField(max_length=20, choices=STATUSES, default="Pending")
    clinical_summary = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.referral_no:
            self.referral_no = f"REF-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.referral_no} - {self.patient.full_name}"
