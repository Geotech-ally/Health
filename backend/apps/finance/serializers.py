from rest_framework import serializers

from apps.appointments.models import Appointment
from apps.patients.models import Patient

from .models import Invoice, Payment


class InvoiceSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    appointment_no = serializers.CharField(source="appointment.appointment_no", read_only=True)
    patient_id = serializers.SlugRelatedField(
        source="patient",
        slug_field="patient_no",
        queryset=Patient.objects.all(),
        write_only=True,
        required=False,
    )
    appointment_id = serializers.SlugRelatedField(
        source="appointment",
        slug_field="appointment_no",
        queryset=Appointment.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, write_only=True, required=False)
    payment_method = serializers.CharField(
        source="preferred_payment_method",
        write_only=True,
        required=False,
        allow_blank=True,
    )

    class Meta:
        model = Invoice
        fields = [
            "invoice_no",
            "patient",
            "patient_id",
            "patient_name",
            "appointment",
            "appointment_id",
            "appointment_no",
            "total_amount",
            "amount",
            "paid_amount",
            "balance",
            "status",
            "issued_by",
            "issued_at",
            "due_date",
            "preferred_payment_method",
            "payment_method",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "invoice_no",
            "patient",
            "patient_name",
            "appointment",
            "appointment_no",
            "issued_by",
            "paid_amount",
            "balance",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        amount = attrs.pop("amount", None)
        if amount is not None and "total_amount" not in attrs:
            attrs["total_amount"] = amount
        return attrs


class PaymentSerializer(serializers.ModelSerializer):
    invoice_no = serializers.CharField(source="invoice.invoice_no", read_only=True)
    patient_name = serializers.CharField(source="patient.full_name", read_only=True)
    invoice_id = serializers.SlugRelatedField(
        source="invoice",
        slug_field="invoice_no",
        queryset=Invoice.objects.all(),
        write_only=True,
    )
    patient_id = serializers.SlugRelatedField(
        source="patient",
        slug_field="patient_no",
        queryset=Patient.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Payment
        fields = [
            "payment_no",
            "invoice",
            "invoice_id",
            "invoice_no",
            "patient",
            "patient_id",
            "patient_name",
            "amount",
            "payment_method",
            "status",
            "transaction_ref",
            "received_by",
            "payment_date",
            "notes",
            "created_at",
        ]
        read_only_fields = [
            "payment_no",
            "invoice",
            "invoice_no",
            "patient",
            "patient_name",
            "received_by",
            "payment_date",
            "created_at",
        ]
