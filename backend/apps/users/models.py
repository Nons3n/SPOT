from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Cuenta de SPOT.

    Es un modelo propio desde la primera migración porque Django hace muy
    difícil reemplazar el modelo de usuario después.
    """
