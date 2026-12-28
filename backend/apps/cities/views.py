from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import City
from .serializers import CitySerializer


class CityListView(generics.ListAPIView):
    """Ciudades habilitadas."""

    permission_classes = [AllowAny]
    pagination_class = None
    queryset = City.objects.active()
    serializer_class = CitySerializer
