from uuid import uuid4

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


def photo_path(instance, filename):
    # El nombre original puede tener datos personales y sería fácil de adivinar.
    return f"photos/{uuid4().hex}.jpg"


class PlacePhotoQuerySet(models.QuerySet):
    def public(self):
        return self.filter(
            status=PlacePhoto.Status.APPROVED,
            place__status="approved",
            place__city__is_active=True,
        )

    def reported(self):
        """Fotos publicadas con reportes que nadie ha revisado."""
        open_reports = PhotoReport.objects.filter(
            photo=models.OuterRef("pk"), resolved_by=None
        )
        return self.filter(
            models.Exists(open_reports), status=PlacePhoto.Status.APPROVED
        )


class PlacePhoto(models.Model):
    """Foto de un lugar. Se publica cuando alguien de moderación la aprueba."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        APPROVED = "approved", "Aprobada"
        REJECTED = "rejected", "Rechazada"

    place = models.ForeignKey(
        "places.Place",
        on_delete=models.CASCADE,
        related_name="photos",
        verbose_name="lugar",
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="photos",
        verbose_name="subida por",
    )
    image = models.ImageField(
        "imagen", upload_to=photo_path, width_field="width", height_field="height"
    )
    thumbnail = models.ImageField("miniatura", upload_to=photo_path)
    width = models.PositiveIntegerField("ancho", editable=False)
    height = models.PositiveIntegerField("alto", editable=False)
    status = models.CharField(
        "estado",
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    created_at = models.DateTimeField("subida", auto_now_add=True)

    objects = PlacePhotoQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "foto"
        verbose_name_plural = "fotos"

    def __str__(self):
        return f"Foto {self.pk}"


class PhotoLike(models.Model):
    photo = models.ForeignKey(
        PlacePhoto, on_delete=models.CASCADE, related_name="likes"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="photo_likes"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["photo", "user"], name="photos_one_like_per_user"
            )
        ]


class PhotoReview(models.Model):
    """Decisión sobre una foto: quién la tomó, cuándo y por qué."""

    class Decision(models.TextChoices):
        APPROVE = "approve", "Aprobar"
        REJECT = "reject", "Rechazar"

    RESULTING_STATUS = {
        Decision.APPROVE: PlacePhoto.Status.APPROVED,
        Decision.REJECT: PlacePhoto.Status.REJECTED,
    }

    photo = models.ForeignKey(
        PlacePhoto, on_delete=models.CASCADE, related_name="reviews"
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        editable=False,
        related_name="photo_reviews",
        verbose_name="revisado por",
    )
    decision = models.CharField("decisión", max_length=20, choices=Decision.choices)
    reason = models.TextField(
        "motivo",
        max_length=500,
        blank=True,
        help_text="Lo verá quien subió la foto. Obligatorio si se rechaza.",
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
        if self.decision == self.Decision.REJECT and not self.reason.strip():
            raise ValidationError({"reason": "Explica el motivo de la decisión."})
        if self.RESULTING_STATUS[self.decision] == self.photo.status:
            # Aprobar otra vez solo tiene sentido para descartar reportes.
            if not PlacePhoto.objects.reported().filter(pk=self.photo.pk).exists():
                status = self.photo.get_status_display().lower()
                raise ValidationError({"decision": f"La foto ya está {status}."})


class PhotoReport(models.Model):
    """Aviso de una persona sobre una foto publicada."""

    class Reason(models.TextChoices):
        INAPPROPRIATE = "inappropriate", "Contenido inapropiado"
        PRIVACY = "privacy", "Muestra a alguien sin su permiso"
        COPYRIGHT = "copyright", "Usa una foto ajena"
        WRONG_PLACE = "wrong_place", "No corresponde al lugar"
        OTHER = "other", "Otro motivo"

    photo = models.ForeignKey(
        PlacePhoto, on_delete=models.CASCADE, related_name="reports"
    )
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="photo_reports",
        verbose_name="reportado por",
    )
    reason = models.CharField("motivo", max_length=20, choices=Reason.choices)
    details = models.TextField("detalles", max_length=500, blank=True)
    created_at = models.DateTimeField("fecha", auto_now_add=True)
    resolved_by = models.ForeignKey(
        PhotoReview,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resolved_reports",
        verbose_name="resuelto con",
    )

    class Meta:
        ordering = ["created_at", "id"]
        verbose_name = "reporte"
        verbose_name_plural = "reportes"
        constraints = [
            models.UniqueConstraint(
                fields=["photo", "reporter"], name="photos_one_report_per_user"
            )
        ]

    def __str__(self):
        return self.get_reason_display()
