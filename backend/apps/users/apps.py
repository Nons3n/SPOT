from django.apps import AppConfig


class UsersConfig(AppConfig):
    name = "apps.users"
    verbose_name = "usuarios"

    def ready(self):
        from . import signals  # noqa: F401
