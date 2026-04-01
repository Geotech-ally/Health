from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from .models import (User, Patient, Appointment, Invoice, Payment, MedicalRecord,
                     LabRequest, LabResult, Drug, Prescription, PrescriptionItem, Referral)
from .serializers import (UserSerializer, PatientSerializer, AppointmentSerializer,
                          InvoiceSerializer, PaymentSerializer, MedicalRecordSerializer,
                          LabRequestSerializer, LabResultSerializer, DrugSerializer,
                          PrescriptionSerializer, PrescriptionItemSerializer, ReferralSerializer)

class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().order_by('-id')
    serializer_class = PatientSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            return Patient.objects.filter(email=user.email)
        if user.role == 'Administrator':
            return Patient.objects.none()
        return super().get_queryset()

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def mark_deceased(self, request, pk=None):
        patient = get_object_or_404(Patient, pk=pk)
        if request.user.role != 'Administrator':
            return Response({'detail':'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        patient.status = 'Deceased'
        patient.save()
        return Response(PatientSerializer(patient).data)

class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all().order_by('-scheduled_at')
    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            if pat:
                return Appointment.objects.filter(patient=pat)
            return Appointment.objects.none()
        if user.role not in ['Health Records Officer','Patient','Doctor','Nurse','Administrator']:
            return Appointment.objects.none()
        return super().get_queryset()

    def create(self, request, *args, **kwargs):
        role = request.user.role
        if role not in ['Health Records Officer', 'Patient']:
            return Response({'detail':'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

class InvoiceViewSet(viewsets.ModelViewSet):
    queryset = Invoice.objects.all().order_by('-id')
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return Invoice.objects.filter(patient=pat) if pat else Invoice.objects.none()
        return super().get_queryset()

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all().order_by('-id')
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        if request.user.role not in ['Administrator','Finance Officer','Cashier']:
            return Response({'detail':'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        invoice_id = request.data.get('invoice')
        invoice = get_object_or_404(Invoice, id=invoice_id)
        amount = float(request.data.get('amount', 0))
        if amount <= 0 or amount > invoice.balance:
            return Response({'detail':'Invalid amount'}, status=status.HTTP_400_BAD_REQUEST)
        response = super().create(request, *args, **kwargs)
        invoice.paid_amount += amount
        invoice.save()
        return response

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.all().order_by('username')
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

class MedicalRecordViewSet(viewsets.ModelViewSet):
    queryset = MedicalRecord.objects.all().order_by('-visit_date')
    serializer_class = MedicalRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return MedicalRecord.objects.filter(patient=pat) if pat else MedicalRecord.objects.none()
        if user.role not in ['Doctor', 'Health Records Officer', 'Administrator']:
            return MedicalRecord.objects.none()
        return super().get_queryset()

class LabRequestViewSet(viewsets.ModelViewSet):
    queryset = LabRequest.objects.all().order_by('-created_at')
    serializer_class = LabRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return LabRequest.objects.filter(patient=pat) if pat else LabRequest.objects.none()
        if user.role not in ['Doctor', 'Lab Technician', 'Administrator']:
            return LabRequest.objects.none()
        return super().get_queryset()

class LabResultViewSet(viewsets.ModelViewSet):
    queryset = LabResult.objects.all().order_by('-recorded_at')
    serializer_class = LabResultSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return LabResult.objects.filter(lab_request__patient=pat) if pat else LabResult.objects.none()
        if user.role not in ['Doctor', 'Lab Technician', 'Administrator']:
            return LabResult.objects.none()
        return super().get_queryset()

class DrugViewSet(viewsets.ModelViewSet):
    queryset = Drug.objects.all().order_by('name')
    serializer_class = DrugSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role not in ['Pharmacist', 'Administrator']:
            return Drug.objects.none()
        return super().get_queryset()

class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.all().order_by('-created_at')
    serializer_class = PrescriptionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return Prescription.objects.filter(patient=pat) if pat else Prescription.objects.none()
        if user.role not in ['Doctor', 'Pharmacist', 'Administrator']:
            return Prescription.objects.none()
        return super().get_queryset()

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def dispense(self, request, pk=None):
        prescription = get_object_or_404(Prescription, pk=pk)
        if request.user.role not in ['Pharmacist', 'Administrator']:
            return Response({'detail': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)

        prescription.status = 'Dispensed'
        prescription.dispensed_by = request.user
        prescription.dispensed_at = request.data.get('dispensed_at')
        prescription.save()

        return Response(PrescriptionSerializer(prescription).data)

class PrescriptionItemViewSet(viewsets.ModelViewSet):
    queryset = PrescriptionItem.objects.all()
    serializer_class = PrescriptionItemSerializer
    permission_classes = [IsAuthenticated]

class ReferralViewSet(viewsets.ModelViewSet):
    queryset = Referral.objects.all().order_by('-created_at')
    serializer_class = ReferralSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Patient':
            pat = Patient.objects.filter(email=user.email).first()
            return Referral.objects.filter(patient=pat) if pat else Referral.objects.none()
        if user.role not in ['Doctor', 'Administrator']:
            return Referral.objects.none()
        return super().get_queryset()

