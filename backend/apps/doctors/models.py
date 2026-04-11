import uuid

from django.conf import settings
from django.db import models


class HealthFacility(models.Model):
    FACILITY_TYPES = [
        ("Hospital", "Hospital"),
        ("Specialist Clinic", "Specialist Clinic"),
        ("Laboratory", "Laboratory"),
        ("Pharmacy", "Pharmacy"),
        ("Imaging Centre", "Imaging Centre"),
        ("Referral Centre", "Referral Centre"),
    ]

    facility_code = models.CharField(max_length=20, unique=True, blank=True)
    name = models.CharField(max_length=200)
    facility_type = models.CharField(max_length=50, choices=FACILITY_TYPES, default="Hospital")
    county = models.CharField(max_length=100, blank=True, null=True)
    town = models.CharField(max_length=100, blank=True, null=True)
    departments = models.JSONField(default=list, blank=True)
    contact_phone = models.CharField(max_length=20, blank=True, null=True)
    contact_email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.facility_code:
            self.facility_code = f"FAC-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.facility_code})"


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
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="received_referrals",
    )
    referring_facility = models.CharField(max_length=200, blank=True, null=True)
    receiving_facility = models.CharField(max_length=200, blank=True, null=True)
    from_facility = models.ForeignKey(
        HealthFacility,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="outgoing_referrals",
    )
    to_facility = models.ForeignKey(
        HealthFacility,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="incoming_referrals",
    )
    linked_record = models.ForeignKey(
        "patients.MedicalRecord",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="referrals",
    )
    receiving_department = models.CharField(max_length=100, blank=True, null=True)
    reason = models.TextField()
    specialty_required = models.CharField(max_length=120, blank=True, null=True)
    priority = models.CharField(max_length=20, choices=PRIORITIES, default="Routine")
    status = models.CharField(max_length=20, choices=STATUSES, default="Pending")
    clinical_summary = models.TextField(blank=True, null=True)
    diagnosis = models.TextField(blank=True, null=True)
    patient_notes = models.TextField(blank=True, null=True)
    test_results = models.TextField(blank=True, null=True)
    supporting_documents = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True, null=True)
    feedback_summary = models.TextField(blank=True, null=True)
    accepted_at = models.DateTimeField(blank=True, null=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.referral_no:
            self.referral_no = f"REF-{uuid.uuid4().hex[:8].upper()}"
        if self.from_facility_id:
            self.referring_facility = self.from_facility.name
        if self.to_facility_id:
            self.receiving_facility = self.to_facility.name
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.referral_no} - {self.patient.full_name}"


class ReferralFeedback(models.Model):
    referral = models.ForeignKey(Referral, on_delete=models.CASCADE, related_name="feedbacks")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="referral_feedback_entries",
    )
    facility = models.ForeignKey(
        HealthFacility,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="feedback_entries",
    )
    outcome = models.CharField(max_length=200)
    notes = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.referral.referral_no} - {self.outcome}"
