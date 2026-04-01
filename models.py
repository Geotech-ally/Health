from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ROLE_CHOICES = [
        ('Patient', 'Patient'),
        ('Doctor', 'Doctor'),
        ('Nurse', 'Nurse'),
        ('Lab Technician', 'Lab Technician'),
        ('Pharmacist', 'Pharmacist'),
        ('Health Records Officer', 'Health Records Officer'),
        ('Finance Officer', 'Finance Officer'),
        ('Cashier', 'Cashier'),
        ('Administrator', 'Administrator'),
    ]
    role = models.CharField(max_length=64, choices=ROLE_CHOICES, default='Patient')
    staff_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    department = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.role})"

class Patient(models.Model):
    patient_no = models.CharField(max_length=20, unique=True)
    full_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10)
    blood_type = models.CharField(max_length=5, blank=True, null=True)
    national_id = models.CharField(max_length=30, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    emergency_contact_name = models.CharField(max_length=100, blank=True, null=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True, null=True)
    allergies = models.TextField(blank=True, null=True)
    medical_history = models.TextField(blank=True, null=True)
    insurance_provider = models.CharField(max_length=100, blank=True, null=True)
    insurance_number = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, default='Active')
    registered_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"{self.patient_no} - {self.full_name}"

class Appointment(models.Model):
    APPOINTMENT_STATUSES = [
        ('Scheduled', 'Scheduled'),
        ('Confirmed', 'Confirmed'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
        ('No Show', 'No Show'),
    ]

    PRIORITIES = [
        ('Routine', 'Routine'),
        ('Urgent', 'Urgent'),
        ('STAT', 'STAT'),
        ('Emergency', 'Emergency'),
    ]

    appointment_no = models.CharField(max_length=20, unique=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='appointments')
    scheduled_at = models.DateTimeField()
    reason = models.TextField()
    department = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=APPOINTMENT_STATUSES, default='Scheduled')
    priority = models.CharField(max_length=20, choices=PRIORITIES, default='Routine')
    notes = models.TextField(blank=True, null=True)
    booked_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='booked_appointments')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.appointment_no} - {self.patient.full_name}"

class Invoice(models.Model):
    INVOICE_STATUSES = [
        ('Draft', 'Draft'),
        ('Issued', 'Issued'),
        ('Paid', 'Paid'),
        ('Partially Paid', 'Partially Paid'),
        ('Overdue', 'Overdue'),
        ('Cancelled', 'Cancelled'),
    ]

    PAYMENT_METHODS = [
        ('Cash', 'Cash'),
        ('M-Pesa', 'M-Pesa'),
        ('Airtel Money', 'Airtel Money'),
        ('Bank Transfer', 'Bank Transfer'),
        ('Credit Card', 'Credit Card'),
        ('Debit Card', 'Debit Card'),
        ('NHIF', 'NHIF'),
        ('Private Insurance', 'Private Insurance'),
    ]

    invoice_no = models.CharField(max_length=20, unique=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='invoices')
    appointment = models.ForeignKey(Appointment, on_delete=models.SET_NULL, null=True, blank=True, related_name='invoices')
    total_amount = models.FloatField(default=0.0)
    paid_amount = models.FloatField(default=0.0)
    balance = models.FloatField(default=0.0)
    status = models.CharField(max_length=20, choices=INVOICE_STATUSES, default='Draft')
    issued_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='issued_invoices')
    issued_at = models.DateTimeField(blank=True, null=True)
    due_date = models.DateField(blank=True, null=True)
    preferred_payment_method = models.CharField(max_length=50, choices=PAYMENT_METHODS, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.total_amount = round(self.total_amount, 2)
        self.paid_amount = round(self.paid_amount, 2)
        self.balance = round(max(self.total_amount - self.paid_amount, 0.0), 2)
        if self.balance <= 0:
            self.status = 'Paid'
        elif self.paid_amount > 0:
            self.status = 'Partially Paid'
        super().save(*args, **kwargs)

    def __str__(self):
        return self.invoice_no

class Payment(models.Model):
    PAYMENT_METHODS = [
        ('Cash', 'Cash'),
        ('M-Pesa', 'M-Pesa'),
        ('Airtel Money', 'Airtel Money'),
        ('Bank Transfer', 'Bank Transfer'),
        ('Credit Card', 'Credit Card'),
        ('Debit Card', 'Debit Card'),
        ('NHIF', 'NHIF'),
        ('Private Insurance', 'Private Insurance'),
    ]

    PAYMENT_STATUSES = [
        ('Pending', 'Pending'),
        ('Completed', 'Completed'),
        ('Failed', 'Failed'),
        ('Refunded', 'Refunded'),
    ]

    payment_no = models.CharField(max_length=20, unique=True)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='payments')
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='payments')
    amount = models.FloatField()
    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHODS)
    status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default='Completed')
    transaction_ref = models.CharField(max_length=255, blank=True, null=True)
    received_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='received_payments')
    payment_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.payment_no} - {self.amount}"

class MedicalRecord(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='medical_records')
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='medical_records')
    visit_date = models.DateTimeField(auto_now_add=True)
    chief_complaint = models.TextField()
    history = models.TextField(blank=True, null=True)
    examination = models.TextField(blank=True, null=True)
    diagnosis = models.TextField()
    treatment_plan = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"Record for {self.patient.full_name} - {self.visit_date.date()}"

class LabRequest(models.Model):
    PRIORITIES = [
        ('Routine', 'Routine'),
        ('Urgent', 'Urgent'),
        ('STAT', 'STAT'),
    ]

    STATUSES = [
        ('Pending', 'Pending'),
        ('Processing', 'Processing'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
    ]

    lab_no = models.CharField(max_length=20, unique=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='lab_requests')
    ordered_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ordered_tests')
    test_name = models.CharField(max_length=200)
    test_code = models.CharField(max_length=30, blank=True, null=True)
    priority = models.CharField(max_length=20, choices=PRIORITIES, default='Routine')
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')
    clinical_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.lab_no} - {self.test_name}"

class LabResult(models.Model):
    FLAGS = [
        ('normal', 'Normal'),
        ('low', 'Low'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]

    lab_request = models.ForeignKey(LabRequest, on_delete=models.CASCADE, related_name='results')
    recorded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='recorded_results')
    parameter = models.CharField(max_length=100)
    value = models.CharField(max_length=100)
    unit = models.CharField(max_length=30, blank=True, null=True)
    reference_range = models.CharField(max_length=60, blank=True, null=True)
    flag = models.CharField(max_length=20, choices=FLAGS, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    recorded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.parameter}: {self.value}"

class Drug(models.Model):
    FORMS = [
        ('Tablet', 'Tablet'),
        ('Capsule', 'Capsule'),
        ('Syrup', 'Syrup'),
        ('Injection', 'Injection'),
        ('Cream', 'Cream'),
        ('Drops', 'Drops'),
        ('Inhaler', 'Inhaler'),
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
        ('Pending', 'Pending'),
        ('Dispensed', 'Dispensed'),
        ('Cancelled', 'Cancelled'),
    ]

    rx_number = models.CharField(max_length=20, unique=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='prescriptions')
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='prescriptions')
    dispensed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='dispensed_prescriptions')
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')
    notes = models.TextField(blank=True, null=True)
    dispensed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Rx {self.rx_number} - {self.patient.full_name}"

class PrescriptionItem(models.Model):
    prescription = models.ForeignKey(Prescription, on_delete=models.CASCADE, related_name='items')
    drug = models.ForeignKey(Drug, on_delete=models.CASCADE, related_name='prescription_items')
    dosage = models.CharField(max_length=100)
    frequency = models.CharField(max_length=100)
    duration = models.CharField(max_length=50)
    quantity = models.IntegerField()
    instructions = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.drug.name} - {self.dosage}"

class Referral(models.Model):
    PRIORITIES = [
        ('Routine', 'Routine'),
        ('Urgent', 'Urgent'),
        ('Emergency', 'Emergency'),
    ]

    STATUSES = [
        ('Pending', 'Pending'),
        ('Accepted', 'Accepted'),
        ('In Transit', 'In Transit'),
        ('Completed', 'Completed'),
        ('Rejected', 'Rejected'),
    ]

    referral_no = models.CharField(max_length=20, unique=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='referrals')
    referring_doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='referrals')
    referring_facility = models.CharField(max_length=200, blank=True, null=True)
    receiving_facility = models.CharField(max_length=200)
    receiving_department = models.CharField(max_length=100, blank=True, null=True)
    reason = models.TextField()
    priority = models.CharField(max_length=20, choices=PRIORITIES, default='Routine')
    status = models.CharField(max_length=20, choices=STATUSES, default='Pending')
    clinical_summary = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Referral {self.referral_no} - {self.patient.full_name}"
