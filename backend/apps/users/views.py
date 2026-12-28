from rest_framework import generics

from .serializers import MeSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """Cuenta y perfil de quien tiene la sesión iniciada."""

    http_method_names = ["get", "patch", "head", "options"]
    serializer_class = MeSerializer

    def get_object(self):
        return self.request.user.profile
