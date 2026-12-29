from django.db import transaction
from django.db.models import Count, Exists, OuterRef, Subquery, Value
from django.db.models.functions import JSONObject

from .images import process_photo
from .models import PhotoLike, PhotoReport, PhotoReview, PlacePhoto


def with_likes(photos, user):
    """Agrega cuántos likes tiene cada foto y si `user` le dio uno."""
    liked = Value(False)
    if user.is_authenticated:
        liked = Exists(PhotoLike.objects.filter(photo=OuterRef("pk"), user=user))
    return photos.annotate(like_count=Count("likes"), liked=liked)


def with_cover(places):
    """Agrega la portada de cada lugar: su foto publicada con más likes."""
    covers = (
        PlacePhoto.objects.public()
        .filter(place=OuterRef("pk"))
        .annotate(like_count=Count("likes"))
        .order_by("-like_count", "id")
    )
    data = JSONObject(image="image", thumbnail="thumbnail")
    return places.annotate(cover_files=Subquery(covers.values(data=data)[:1]))


def add_photo(*, place, user, file):
    image, thumbnail = process_photo(file)
    return PlacePhoto.objects.create(
        place=place, uploaded_by=user, image=image, thumbnail=thumbnail
    )


@transaction.atomic
def review_photo(*, photo, reviewer, decision, reason=""):
    """Registra una decisión, cambia el estado y cierra los reportes abiertos."""
    # Bloquea la foto para que dos personas no decidan a la vez.
    photo = PlacePhoto.objects.select_for_update().get(pk=photo.pk)
    review = PhotoReview(
        photo=photo, reviewer=reviewer, decision=decision, reason=reason.strip()
    )
    review.full_clean()
    review.save()
    photo.status = PhotoReview.RESULTING_STATUS[decision]
    photo.save(update_fields=["status"])
    PhotoReport.objects.filter(photo=photo, resolved_by=None).update(resolved_by=review)
    return review
