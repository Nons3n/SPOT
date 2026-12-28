from django.contrib.gis.db.models import PointField
from django.contrib.gis.db.models.functions import Distance
from django.core.validators import MinValueValidator
from django.db import models


class CityQuerySet(models.QuerySet):
    def active(self):
        return self.filter(is_active=True)

    def covering(self, point):
        """Ciudad habilitada que cubre el punto, o None."""
        cities = self.active().annotate(distance=Distance("center", point))
        for city in cities.order_by("distance"):
            if city.distance.km <= city.radius_km:
                return city
        return None


class City(models.Model):
    name = models.CharField("nombre", max_length=100)
    slug = models.SlugField("identificador", unique=True)
    center = PointField("centro", geography=True)
    radius_km = models.PositiveIntegerField(
        "radio en km",
        validators=[MinValueValidator(1)],
        help_text="Hasta dónde se aceptan lugares, contado desde el centro.",
    )
    is_active = models.BooleanField("habilitada", default=True)

    objects = CityQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        verbose_name = "ciudad"
        verbose_name_plural = "ciudades"

    def __str__(self):
        return self.name
