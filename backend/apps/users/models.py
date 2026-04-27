from django.contrib.auth.models import AbstractUser
from django.db import models
from datetime import date


class User(AbstractUser):
    ROLE_CHOICES = [
        ("Patient", "Patient"),
        ("Doctor", "Doctor"),
        ("Nurse", "Nurse"),
        ("Lab Technician", "Lab Technician"),
        ("Pharmacist", "Pharmacist"),
        ("Health Records Officer", "Health Records Officer"),
        ("Finance Officer", "Finance Officer"),
        ("Cashier", "Cashier"),
        ("Administrator", "Administrator"),
    ]

    role = models.CharField(max_length=64, choices=ROLE_CHOICES, default="Patient")
    staff_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    id_number = models.CharField(max_length=50, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    parent_phone = models.CharField(max_length=20, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    age = models.IntegerField(blank=True, null=True)
    hospital_level = models.CharField(max_length=50, blank=True, null=True)
    hospital_name = models.CharField(max_length=200, blank=True, null=True)
    otp_verified = models.BooleanField(default=False)
    is_minor = models.BooleanField(default=False)

    @property
    def name(self):
        full_name = self.get_full_name().strip()
        return full_name or self.username

    @property
    def status(self):
        return "Active" if self.is_active else "Inactive"

    @property
    def dept(self):
        return self.department

    def calculate_age(self):
        if self.date_of_birth:
            today = date.today()
            return today.year - self.date_of_birth.year - ((today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day))
        return None

    def __str__(self):
        return f"{self.username} ({self.role})"
