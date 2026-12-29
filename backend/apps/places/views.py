from django.core.exceptions import ValidationError as DjangoValidationError
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.photos.services import with_cover
from apps.users.permissions import IsModerator

from .models import Category, Place
from .serializers import (
    CategorySerializer,
    ModerationPlaceSerializer,
    ModerationQuerySerializer,
    PlaceQuerySerializer,
    PlaceReviewSerializer,
    PlaceSerializer,
    ProposalSerializer,
)
from .services import filter_places, review_place


class ProposalThrottle(UserRateThrottle):
    """Evita que una cuenta llene la cola de revisión."""

    scope = "proposals"
    rate = "20/day"


class CategoryListView(generics.ListAPIView):
    """Categorías habilitadas."""

    permission_classes = [AllowAny]
    pagination_class = None
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer


class PlaceListView(generics.ListAPIView):
    """Lugares publicados. Se puede explorar sin cuenta."""

    permission_classes = [AllowAny]
    serializer_class = PlaceSerializer

    def get_queryset(self):
        places = with_cover(Place.objects.public())
        return places.select_related("city").prefetch_related("categories")

    @extend_schema(parameters=[PlaceQuerySerializer])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def filter_queryset(self, queryset):
        query = PlaceQuerySerializer(data=self.request.query_params)
        query.is_valid(raise_exception=True)
        return filter_places(queryset, **query.validated_data)


class PlaceDetailView(generics.RetrieveAPIView):
    """Ficha de un lugar publicado."""

    permission_classes = [AllowAny]
    serializer_class = PlaceSerializer
    queryset = with_cover(Place.objects.public().select_related("city"))


class ProposalListView(generics.ListCreateAPIView):
    """Propuestas propias. Una propuesta nueva queda pendiente de revisión."""

    permission_classes = [IsAuthenticated]
    serializer_class = ProposalSerializer

    def get_throttles(self):
        return [ProposalThrottle()] if self.request.method == "POST" else []

    def get_queryset(self):
        places = Place.objects.filter(proposed_by=self.request.user.pk)
        return places.select_related("city").prefetch_related("categories", "reviews")

    def perform_create(self, serializer):
        serializer.save(proposed_by=self.request.user)


class ProposalDetailView(generics.RetrieveUpdateAPIView):
    """Propuesta propia. Al corregirla vuelve a quedar pendiente."""

    http_method_names = ["get", "patch", "head", "options"]
    permission_classes = [IsAuthenticated]
    serializer_class = ProposalSerializer

    def get_queryset(self):
        return Place.objects.filter(proposed_by=self.request.user.pk)

    def perform_update(self, serializer):
        editable = [Place.Status.PENDING, Place.Status.CHANGES_REQUESTED]
        if serializer.instance.status not in editable:
            raise ValidationError("Esta propuesta ya fue revisada.")
        serializer.save(status=Place.Status.PENDING)


class ModerationListView(generics.ListAPIView):
    """Lugares por revisar, del más antiguo al más nuevo."""

    permission_classes = [IsModerator]
    serializer_class = ModerationPlaceSerializer
    queryset = (
        Place.objects.select_related("city", "proposed_by__profile")
        .prefetch_related("categories", "reviews")
        .order_by("created_at", "id")
    )

    @extend_schema(parameters=[ModerationQuerySerializer])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def filter_queryset(self, queryset):
        query = ModerationQuerySerializer(data=self.request.query_params)
        query.is_valid(raise_exception=True)
        return queryset.filter(status=query.validated_data["status"])


class ModerationReviewView(APIView):
    """Aprueba, rechaza o pide cambios. Sin aprobar, el motivo es obligatorio."""

    permission_classes = [IsModerator]

    @extend_schema(request=PlaceReviewSerializer, responses=ModerationPlaceSerializer)
    def post(self, request, pk):
        place = generics.get_object_or_404(Place, pk=pk)
        serializer = PlaceReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            review = review_place(
                place=place, reviewer=request.user, **serializer.validated_data
            )
        except DjangoValidationError as error:
            raise ValidationError(error.message_dict) from error
        return Response(ModerationPlaceSerializer(review.place).data)
