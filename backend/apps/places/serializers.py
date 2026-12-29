from django.contrib.gis.geos import Point, Polygon
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.cities.models import City
from apps.photos.serializers import CoverSerializer
from apps.photos.services import with_cover
from config.fields import LocationField

from .models import Category, Place, PlaceReview
from .services import possible_duplicates


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["name", "slug"]


class PlaceSerializer(serializers.ModelSerializer):
    """Ficha pública de un lugar."""

    city = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    categories = CategorySerializer(many=True, read_only=True)
    location = LocationField()
    cover = CoverSerializer(
        source="cover_files",
        read_only=True,
        allow_null=True,
        help_text="Foto publicada con más likes, si hay alguna.",
    )
    distance_m = serializers.SerializerMethodField(
        help_text="Metros hasta el punto buscado. Solo viene al buscar por cercanía."
    )

    class Meta:
        model = Place
        fields = [
            "id",
            "name",
            "description",
            "address",
            "location",
            "city",
            "categories",
            "cover",
            "distance_m",
        ]

    def get_distance_m(self, place) -> int | None:
        distance = getattr(place, "distance", None)
        return None if distance is None else round(distance.m)


class PlaceReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlaceReview
        fields = ["decision", "reason", "created_at"]
        read_only_fields = ["created_at"]


class ProposalSerializer(PlaceSerializer):
    """Propuesta vista por quien la envió."""

    categories = serializers.SlugRelatedField(
        slug_field="slug",
        many=True,
        allow_empty=False,
        queryset=Category.objects.filter(is_active=True),
    )
    reviews = PlaceReviewSerializer(many=True, read_only=True)
    possible_duplicates = serializers.SerializerMethodField(
        help_text="Lugares ya publicados que podrían ser el mismo."
    )

    class Meta(PlaceSerializer.Meta):
        fields = [
            "id",
            "name",
            "description",
            "address",
            "location",
            "city",
            "categories",
            "status",
            "created_at",
            "reviews",
            "possible_duplicates",
        ]
        read_only_fields = ["status", "created_at"]

    def validate(self, attrs):
        if "location" in attrs:
            city = City.objects.covering(attrs["location"])
            if city is None:
                raise serializers.ValidationError(
                    {"location": "SPOT todavía no está disponible en esa ubicación."}
                )
            attrs["city"] = city
        return attrs

    @extend_schema_field(PlaceSerializer(many=True))
    def get_possible_duplicates(self, place):
        places = possible_duplicates(place, self.duplicate_candidates())
        places = places.select_related("city").prefetch_related("categories")
        places = with_cover(places)[:5]
        return PlaceSerializer(places, many=True).data

    def duplicate_candidates(self):
        # No mostrar propuestas ajenas que aún no se publican.
        return Place.objects.public()


class ModerationPlaceSerializer(ProposalSerializer):
    """Propuesta vista por moderadores."""

    proposed_by = serializers.SerializerMethodField()

    class Meta(ProposalSerializer.Meta):
        fields = [*ProposalSerializer.Meta.fields, "proposed_by"]

    def get_proposed_by(self, place) -> str | None:
        """Nombre visible, si la persona tiene uno."""
        if place.proposed_by is None:
            return None
        return place.proposed_by.profile.display_name

    def duplicate_candidates(self):
        return None


class PlaceQuerySerializer(serializers.Serializer):
    """Filtros de búsqueda. Se pueden combinar."""

    city = serializers.SlugField(required=False)
    categories = serializers.CharField(
        required=False,
        help_text="Una o más, separadas por comas. Muestra lugares con cualquiera.",
    )
    search = serializers.CharField(required=False, max_length=100)
    near = serializers.CharField(
        required=False, help_text="lat,lng. Ordena del más cercano al más lejano."
    )
    radius = serializers.IntegerField(
        required=False, min_value=1, max_value=50_000, help_text="Metros desde near."
    )
    bbox = serializers.CharField(
        required=False,
        help_text="Zona visible del mapa: lat_sur,lng_oeste,lat_norte,lng_este.",
    )

    def _numbers(self, value, names):
        try:
            numbers = [float(part) for part in value.split(",")]
        except ValueError:
            numbers = []
        limits = [90 if name.startswith("lat") else 180 for name in names]
        # La comparación también descarta "nan" e "inf".
        if len(numbers) != len(names) or not all(
            -limit <= number <= limit
            for number, limit in zip(numbers, limits, strict=True)
        ):
            raise serializers.ValidationError(f"Usa el formato {','.join(names)}.")
        return numbers

    def validate_categories(self, value):
        return [slug.strip() for slug in value.split(",") if slug.strip()]

    def validate_near(self, value):
        lat, lng = self._numbers(value, ["lat", "lng"])
        return Point(lng, lat, srid=4326)

    def validate_bbox(self, value):
        south, west, north, east = self._numbers(
            value, ["lat_sur", "lng_oeste", "lat_norte", "lng_este"]
        )
        if south >= north or west >= east:
            raise serializers.ValidationError("El sur y el oeste van primero.")
        box = Polygon.from_bbox((west, south, east, north))
        box.srid = 4326
        return box

    def validate(self, attrs):
        if "radius" in attrs and "near" not in attrs:
            raise serializers.ValidationError({"radius": "Necesita near."})
        return attrs


class ModerationQuerySerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Place.Status.choices, default=Place.Status.PENDING
    )
