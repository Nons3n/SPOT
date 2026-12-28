from django.conf import settings
from django.contrib.gis.db.models import PointField
from django.core.exceptions import ValidationError
from django.db import models

from apps.cities.models import City


class Category(models.Model):
    name = models.CharField("nombre", max_length=60, unique=True)
    slug = models.SlugField("identificador", unique=True)
    is_active = models.BooleanField("habilitada", default=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "categoría"
        verbose_name_plural = "categorías"

    def __str__(self):
        return self.name


class PlaceQuerySet(models.QuerySet):
    def public(self):
        return self.filter(status=Place.Status.APPROVED, city__is_active=True)


class Place(models.Model):
    """Lugar de SPOT. Una propuesta es un lugar que todavía no se aprueba."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        CHANGES_REQUESTED = "changes_requested", "Con cambios solicitados"
        APPROVED = "approved", "Aprobado"
        REJECTED = "rejected", "Rechazado"

    name = models.CharField("nombre", max_length=120)
    description = models.TextField("descripción", max_length=1000)
    address = models.CharField("dirección", max_length=200, blank=True)
    location = PointField("ubicación", geography=True)
    city = models.ForeignKey(
        City, on_delete=models.PROTECT, related_name="places", verbose_name="ciudad"
    )
    categories = models.ManyToManyField(
        Category, related_name="places", verbose_name="categorías"
    )
    status = models.CharField(
        "estado",
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    proposed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="proposed_places",
        verbose_name="propuesto por",
    )
    created_at = models.DateTimeField("creado", auto_now_add=True)
    updated_at = models.DateTimeField("actualizado", auto_now=True)

    objects = PlaceQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "lugar"
        verbose_name_plural = "lugares"

    def __str__(self):
        return self.name


class PlaceReview(models.Model):
    """Decisión sobre un lugar: quién la tomó, cuándo y por qué."""

    class Decision(models.TextChoices):
        APPROVE = "approve", "Aprobar"
        REQUEST_CHANGES = "request_changes", "Solicitar cambios"
        REJECT = "reject", "Rechazar"

    RESULTING_STATUS = {
        Decision.APPROVE: Place.Status.APPROVED,
        Decision.REQUEST_CHANGES: Place.Status.CHANGES_REQUESTED,
        Decision.REJECT: Place.Status.REJECTED,
    }
    # Un lugar publicado se puede retirar, y uno rechazado se puede recuperar.
    ALLOWED_DECISIONS = {
        Place.Status.PENDING: set(Decision),
        Place.Status.CHANGES_REQUESTED: {Decision.REJECT},
        Place.Status.APPROVED: {Decision.REQUEST_CHANGES, Decision.REJECT},
        Place.Status.REJECTED: {Decision.APPROVE},
    }

    place = models.ForeignKey(Place, on_delete=models.CASCADE, related_name="reviews")
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        editable=False,
        related_name="place_reviews",
        verbose_name="revisado por",
    )
    decision = models.CharField("decisión", max_length=20, choices=Decision.choices)
    reason = models.TextField(
        "motivo",
        max_length=500,
        blank=True,
        help_text="Lo verá quien propuso el lugar. Obligatorio si no se aprueba.",
    )
    created_at = models.DateTimeField("fecha", auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "revisión"
        verbose_name_plural = "revisiones"

    def __str__(self):
        return self.get_decision_display()

    def clean(self):
        if self.decision not in self.Decision.values:
            return  # Django ya informa este error en el campo.
        if self.decision != self.Decision.APPROVE and not self.reason.strip():
            raise ValidationError({"reason": "Explica el motivo de la decisión."})
        if self.decision not in self.ALLOWED_DECISIONS[self.place.status]:
            status = self.place.get_status_display().lower()
            raise ValidationError(
                {"decision": f"No se puede: el lugar está {status}."},
            )
