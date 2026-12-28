from django.contrib.gis.geos import Point
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers


class CoordinatesSerializer(serializers.Serializer):
    lat = serializers.FloatField(min_value=-90, max_value=90)
    lng = serializers.FloatField(min_value=-180, max_value=180)


@extend_schema_field(CoordinatesSerializer)
class LocationField(serializers.Field):
    """Convierte un punto de la base en {"lat": ..., "lng": ...} y al revés."""

    def to_representation(self, value):
        return {"lat": value.y, "lng": value.x}

    def to_internal_value(self, data):
        coordinates = CoordinatesSerializer(data=data)
        coordinates.is_valid(raise_exception=True)
        values = coordinates.validated_data
        return Point(values["lng"], values["lat"], srid=4326)
