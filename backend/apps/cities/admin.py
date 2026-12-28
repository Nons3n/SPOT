from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import City


@admin.register(City)
class CityAdmin(GISModelAdmin):
    list_display = ["name", "radius_km", "is_active"]
    prepopulated_fields = {"slug": ["name"]}
