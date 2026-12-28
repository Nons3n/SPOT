from allauth.account.models import EmailAddress
from django.contrib.auth.models import AbstractUser
from django.contrib.auth.models import UserManager as DjangoUserManager
from django.db import models, transaction
from django.db.models.functions import Lower


class UserManager(DjangoUserManager):
    @transaction.atomic
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault("role", User.Role.ADMIN)
        user = super().create_superuser(username, email, password, **extra_fields)
        if user.email:
            # Quien crea un superusuario ya controla el servidor. Sin esto, su
            # contraseña se borraría la primera vez que entrara con Google.
            EmailAddress.objects.create(
                user=user, email=user.email.lower(), verified=True, primary=True
            )
        return user


class User(AbstractUser):
    """Cuenta de SPOT.

    Las personas entran con su correo o con Google. El nombre de usuario se
    genera solo y se usa únicamente en la administración de Django.
    """

    class Role(models.TextChoices):
        USER = "user", "Usuario"
        MODERATOR = "moderator", "Moderador"
        ADMIN = "admin", "Administrador"

    role = models.CharField(
        "rol", max_length=20, choices=Role.choices, default=Role.USER
    )

    objects = UserManager()

    class Meta(AbstractUser.Meta):
        constraints = [
            models.UniqueConstraint(
                Lower("email"),
                condition=~models.Q(email=""),
                name="users_user_unique_email",
            )
        ]

    @property
    def is_administrator(self):
        return self.is_superuser or self.role == self.Role.ADMIN

    @property
    def is_moderator(self):
        """Los administradores también pueden moderar."""
        return self.is_administrator or self.role == self.Role.MODERATOR


class UserProfile(models.Model):
    """Datos públicos de una cuenta. La foto se agregará con las fotografías."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    display_name = models.CharField("nombre visible", max_length=80, blank=True)
    bio = models.CharField("descripción", max_length=300, blank=True)

    class Meta:
        verbose_name = "perfil"
        verbose_name_plural = "perfiles"

    def __str__(self):
        return self.display_name or f"Perfil {self.pk}"
