from decimal import Decimal

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Invoice, Payment
from .serializers import InvoiceSerializer, PaymentSerializer


class InvoiceViewSet(viewsets.ModelViewSet):
    queryset = Invoice.objects.all().order_by("-created_at")
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "invoice_no"

    def get_queryset(self):
        user = self.request.user
        if user.role == "Patient":
            return Invoice.objects.filter(patient__email=user.email)
        return super().get_queryset()

    def perform_create(self, serializer):
        serializer.save(issued_by=self.request.user, issued_at=timezone.now())


class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all().order_by("-created_at")
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "payment_no"

    def create(self, request, *args, **kwargs):
        if request.user.role not in ["Administrator", "Finance Officer", "Cashier"]:
            return Response({"detail": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        patient = serializer.validated_data.get("patient") or serializer.validated_data["invoice"].patient
        payment = serializer.save(received_by=self.request.user, patient=patient)
        invoice = payment.invoice
        invoice.paid_amount = (invoice.paid_amount or Decimal("0.00")) + payment.amount
        invoice.save()
