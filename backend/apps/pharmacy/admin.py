from django.contrib import admin

from .models import Drug, Prescription, PrescriptionItem


admin.site.register(Drug)
admin.site.register(Prescription)
admin.site.register(PrescriptionItem)
