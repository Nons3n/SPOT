from django.apps import AppConfig


class PhotosConfig(AppConfig):
    name = "apps.photos"
    verbose_name = "fotografías"

    def ready(self):
        from . import signals  # noqa: F401
