from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import PlacePhoto


@receiver(post_delete, sender=PlacePhoto)
def delete_files(instance, **kwargs):
    """Borra los archivos solo si el borrado de la foto se confirma."""
    for file in (instance.image, instance.thumbnail):
        transaction.on_commit(lambda file=file: file.storage.delete(file.name))
