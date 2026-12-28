from django.contrib.gis.db.models.functions import Distance
from django.contrib.gis.measure import D
from django.contrib.postgres.search import TrigramSimilarity
from django.db import transaction
from django.db.models import Q

from .models import Place, PlaceReview

DUPLICATE_RADIUS_M = 200
DUPLICATE_NAME_SIMILARITY = 0.3
SAME_SPOT_RADIUS_M = 15


def filter_places(
    queryset, *, city=None, categories=(), search="", near=None, radius=None, bbox=None
):
    """Combina filtros. Varias categorías suman resultados, no los restan."""
    if city:
        queryset = queryset.filter(city__slug=city)
    if categories:
        # Subconsulta: evita repetir un lugar que calza con dos categorías.
        matching = Place.categories.through.objects.filter(
            category__slug__in=categories, category__is_active=True
        )
        queryset = queryset.filter(pk__in=matching.values("place_id"))
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) | Q(description__icontains=search)
        )
    if bbox:
        queryset = queryset.filter(location__coveredby=bbox)
    if near:
        queryset = queryset.annotate(distance=Distance("location", near))
        if radius:
            queryset = queryset.filter(location__dwithin=(near, D(m=radius)))
        queryset = queryset.order_by("distance", "id")
    return queryset


def possible_duplicates(place, queryset=None):
    """Lugares cercanos con nombre parecido, o casi en el mismo punto."""
    if queryset is None:
        queryset = Place.objects.exclude(status=Place.Status.REJECTED)
    return (
        queryset.exclude(pk=place.pk)
        .filter(location__dwithin=(place.location, D(m=DUPLICATE_RADIUS_M)))
        .annotate(
            distance=Distance("location", place.location),
            similarity=TrigramSimilarity("name", place.name),
        )
        .filter(
            Q(similarity__gte=DUPLICATE_NAME_SIMILARITY)
            | Q(distance__lte=D(m=SAME_SPOT_RADIUS_M))
        )
        .order_by("distance", "id")
    )


@transaction.atomic
def review_place(*, place, reviewer, decision, reason=""):
    """Registra una decisión y cambia el estado. Lanza ValidationError si no se puede."""
    # Bloquea el lugar para que dos personas no decidan a la vez.
    place = Place.objects.select_for_update().get(pk=place.pk)
    review = PlaceReview(
        place=place, reviewer=reviewer, decision=decision, reason=reason.strip()
    )
    review.full_clean()
    review.save()
    place.status = PlaceReview.RESULTING_STATUS[decision]
    place.save(update_fields=["status", "updated_at"])
    return review
