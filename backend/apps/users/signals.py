from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import User, UserProfile


@receiver(post_save, sender=User)
def create_profile(sender, instance, created, raw, **kwargs):
    if created and not raw:
        # Google entrega el nombre; con correo y contraseña queda vacío.
        UserProfile.objects.create(
            user=instance, display_name=instance.get_full_name()[:80]
        )
