from rest_framework import serializers

from .models import User, UserProfile


class MeSerializer(serializers.ModelSerializer):
    """Cuenta propia. Solo se pueden cambiar los datos del perfil."""

    id = serializers.IntegerField(source="user.id", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    role = serializers.ChoiceField(
        source="user.role", choices=User.Role.choices, read_only=True
    )

    class Meta:
        model = UserProfile
        fields = ["id", "email", "role", "display_name", "bio"]
