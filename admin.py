from django.contrib import admin
from .models import User, Patient, Appointment, Invoice, Payment

admin.site.register(User)
admin.site.register(Patient)
admin.site.register(Appointment)
admin.site.register(Invoice)
admin.site.register(Payment)
