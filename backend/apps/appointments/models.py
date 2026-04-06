import uuid

from django.conf import settings
from django.db import models


class Appointment(models.Model):
    APPOINTMENT_STATUSES = [
        ("Scheduled", "Scheduled"),
        ("Confirmed", "Confirmed"),
        ("In Progress", "In Progress"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
        ("No Show", "No Show"),
    ]

    PRIORITIES = [
        ("Routine", "Routine"),
        ("Urgent", "Urgent"),
        ("STAT", "STAT"),
        ("Emergency", "Emergency"),
    ]

    appointment_no = models.CharField(max_length=20, unique=True, blank=True)
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="appointments")
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="doctor_appointments",
    )
    scheduled_at = models.DateTimeField()
    reason = models.TextField()
    department = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=APPOINTMENT_STATUSES, default="Scheduled")
    priority = models.CharField(max_length=20, choices=PRIORITIES, default="Routine")
    notes = models.TextField(blank=True, null=True)
    booked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="booked_appointments",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.appointment_no:
            self.appointment_no = f"APT-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.appointment_no} - {self.patient.full_name}"
