from rest_framework import serializers

from config.fields import LocationField

from .models import City


class CitySerializer(serializers.ModelSerializer):
    center = LocationField()

    class Meta:
        model = City
        fields = ["name", "slug", "center", "radius_km"]
