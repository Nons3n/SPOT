from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.places.models import Place
from apps.users.permissions import IsModerator

from .models import PhotoLike, PhotoReport, PlacePhoto
from .serializers import (
    LikeSerializer,
    ModerationPhotoQuerySerializer,
    ModerationPhotoSerializer,
    OwnPhotoQuerySerializer,
    OwnPhotoSerializer,
    PhotoReportSerializer,
    PhotoReviewSerializer,
    PhotoSerializer,
    PhotoUploadSerializer,
)
from .services import add_photo, review_photo, with_likes


class PhotoUploadThrottle(UserRateThrottle):
    scope = "photo-uploads"
    rate = "30/day"


class PhotoReportThrottle(UserRateThrottle):
    scope = "photo-reports"
    rate = "30/day"


class PlacePhotoListView(generics.ListAPIView):
    """Galería de un lugar: primero las fotos con más likes."""

    serializer_class = PhotoSerializer
    parser_classes = [MultiPartParser]

    def get_permissions(self):
        return [IsAuthenticated() if self.request.method == "POST" else AllowAny()]

    def get_throttles(self):
        return [PhotoUploadThrottle()] if self.request.method == "POST" else []

    def get_queryset(self):
        generics.get_object_or_404(Place.objects.public(), pk=self.kwargs["pk"])
        photos = PlacePhoto.objects.public().filter(place=self.kwargs["pk"])
        photos = with_likes(photos, self.request.user)
        photos = photos.select_related("uploaded_by__profile")
        return photos.order_by("-like_count", "id")

    @extend_schema(
        request={"multipart/form-data": PhotoUploadSerializer},
        responses={201: OwnPhotoSerializer},
    )
    def post(self, request, pk):
        """Sube una foto, que queda pendiente de revisión.

        También se pueden agregar fotos a una propuesta propia sin publicar.
        """
        own_proposal = Q(proposed_by=request.user) & ~Q(status=Place.Status.REJECTED)
        places = Place.objects.public() | Place.objects.filter(own_proposal)
        place = generics.get_object_or_404(places, pk=pk)
        serializer = PhotoUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            photo = add_photo(
                place=place, user=request.user, file=serializer.validated_data["image"]
            )
        except DjangoValidationError as error:
            raise ValidationError({"image": error.messages}) from error
        data = OwnPhotoSerializer(photo, context={"request": request}).data
        return Response(data, status=status.HTTP_201_CREATED)


class OwnPhotoListView(generics.ListAPIView):
    """Fotos propias, con el estado de su revisión."""

    permission_classes = [IsAuthenticated]
    serializer_class = OwnPhotoSerializer

    def get_queryset(self):
        photos = PlacePhoto.objects.filter(uploaded_by=self.request.user.pk)
        return photos.select_related("place").prefetch_related("reviews")

    @extend_schema(parameters=[OwnPhotoQuerySerializer])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def filter_queryset(self, queryset):
        query = OwnPhotoQuerySerializer(data=self.request.query_params)
        query.is_valid(raise_exception=True)
        return queryset.filter(**query.validated_data)


class OwnPhotoDetailView(generics.DestroyAPIView):
    """Borra una foto propia, junto con sus archivos."""

    permission_classes = [IsAuthenticated]
    serializer_class = OwnPhotoSerializer

    def get_queryset(self):
        return PlacePhoto.objects.filter(uploaded_by=self.request.user.pk)


class PhotoLikeView(APIView):
    """Da o quita un like. Repetir la solicitud no cambia el resultado."""

    permission_classes = [IsAuthenticated]

    def get_photo(self):
        return generics.get_object_or_404(
            PlacePhoto.objects.public(), pk=self.kwargs["pk"]
        )

    def result(self, photo, liked):
        return Response({"likes": photo.likes.count(), "liked": liked})

    @extend_schema(request=None, responses=LikeSerializer)
    def put(self, request, pk):
        photo = self.get_photo()
        PhotoLike.objects.get_or_create(photo=photo, user=request.user)
        return self.result(photo, True)

    @extend_schema(responses=LikeSerializer)
    def delete(self, request, pk):
        photo = self.get_photo()
        PhotoLike.objects.filter(photo=photo, user=request.user).delete()
        return self.result(photo, False)


class PhotoReportView(APIView):
    """Reporta una foto publicada. Cada persona puede hacerlo una vez por foto."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [PhotoReportThrottle]

    @extend_schema(
        request=PhotoReportSerializer, responses={201: PhotoReportSerializer}
    )
    def post(self, request, pk):
        photo = generics.get_object_or_404(PlacePhoto.objects.public(), pk=pk)
        serializer = PhotoReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report, created = PhotoReport.objects.get_or_create(
            photo=photo, reporter=request.user, defaults=serializer.validated_data
        )
        if not created:
            raise ValidationError("Ya reportaste esta foto.")
        return Response(
            PhotoReportSerializer(report).data, status=status.HTTP_201_CREATED
        )


class ModerationPhotoListView(generics.ListAPIView):
    """Fotos por revisar, de la más antigua a la más nueva."""

    permission_classes = [IsModerator]
    serializer_class = ModerationPhotoSerializer
    queryset = (
        PlacePhoto.objects.select_related("place", "uploaded_by__profile")
        .prefetch_related("reviews", "reports")
        .order_by("created_at", "id")
    )

    @extend_schema(parameters=[ModerationPhotoQuerySerializer])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def filter_queryset(self, queryset):
        query = ModerationPhotoQuerySerializer(data=self.request.query_params)
        query.is_valid(raise_exception=True)
        wanted = query.validated_data["status"]
        if wanted == "reported":
            return queryset.reported()
        return queryset.filter(status=wanted)


class ModerationPhotoReviewView(APIView):
    """Aprueba o rechaza. Si la foto tenía reportes abiertos, quedan resueltos."""

    permission_classes = [IsModerator]

    @extend_schema(request=PhotoReviewSerializer, responses=ModerationPhotoSerializer)
    def post(self, request, pk):
        photo = generics.get_object_or_404(PlacePhoto, pk=pk)
        serializer = PhotoReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            review = review_photo(
                photo=photo, reviewer=request.user, **serializer.validated_data
            )
        except DjangoValidationError as error:
            raise ValidationError(error.message_dict) from error
        data = ModerationPhotoSerializer(review.photo, context={"request": request})
        return Response(data.data)
