import uuid

from django.conf import settings
from django.db import models


class LabRequest(models.Model):
    PRIORITIES = [
        ("Routine", "Routine"),
        ("Urgent", "Urgent"),
        ("STAT", "STAT"),
    ]

    STATUSES = [
        ("Pending", "Pending"),
        ("Processing", "Processing"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    ]

    lab_no = models.CharField(max_length=20, unique=True, blank=True)
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="lab_requests")
    ordered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ordered_tests",
    )
    test_name = models.CharField(max_length=200)
    test_code = models.CharField(max_length=30, blank=True, null=True)
    priority = models.CharField(max_length=20, choices=PRIORITIES, default="Routine")
    status = models.CharField(max_length=20, choices=STATUSES, default="Pending")
    clinical_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.lab_no:
            self.lab_no = f"LAB-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.lab_no} - {self.test_name}"


class LabResult(models.Model):
    FLAGS = [
        ("normal", "Normal"),
        ("low", "Low"),
        ("high", "High"),
        ("critical", "Critical"),
    ]

    lab_request = models.ForeignKey(LabRequest, on_delete=models.CASCADE, related_name="results")
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recorded_results",
    )
    parameter = models.CharField(max_length=100)
    value = models.CharField(max_length=100)
    unit = models.CharField(max_length=30, blank=True, null=True)
    reference_range = models.CharField(max_length=60, blank=True, null=True)
    flag = models.CharField(max_length=20, choices=FLAGS, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    recorded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.parameter}: {self.value}"
