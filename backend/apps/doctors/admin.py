from django.contrib import admin

from .models import HealthFacility, Referral, ReferralFeedback


@admin.register(HealthFacility)
class HealthFacilityAdmin(admin.ModelAdmin):
    list_display = ("facility_code", "name", "facility_type", "county", "is_active")
    list_filter = ("facility_type", "county", "is_active")
    search_fields = ("facility_code", "name", "town", "county")


class ReferralFeedbackInline(admin.TabularInline):
    model = ReferralFeedback
    extra = 0


@admin.register(Referral)
class ReferralAdmin(admin.ModelAdmin):
    list_display = (
        "referral_no",
        "patient",
        "referring_doctor",
        "referring_facility",
        "receiving_facility",
        "status",
        "priority",
        "created_at",
    )
    list_filter = ("status", "priority", "referring_facility", "receiving_facility")
    search_fields = ("referral_no", "patient__full_name", "reason", "diagnosis")
    inlines = [ReferralFeedbackInline]


@admin.register(ReferralFeedback)
class ReferralFeedbackAdmin(admin.ModelAdmin):
    list_display = ("referral", "author", "facility", "outcome", "created_at")
    list_filter = ("facility", "outcome")
    search_fields = ("referral__referral_no", "author__username", "notes", "outcome")
