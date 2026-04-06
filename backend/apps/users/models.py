from django.contrib.auth.models import AbstractUser
from django.db import models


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

    def __str__(self):
        return f"{self.username} ({self.role})"
