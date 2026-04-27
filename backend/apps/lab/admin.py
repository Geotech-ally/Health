from django.contrib import admin

from .models import LabRequest, LabResult


admin.site.register(LabRequest)
admin.site.register(LabResult)
