from django.core.files.storage import default_storage
from rest_framework import serializers

from .models import PhotoReport, PhotoReview, PlacePhoto


class CoverSerializer(serializers.Serializer):
    """Direcciones de una foto. Si empiezan con "/", son de este servidor."""

    image = serializers.SerializerMethodField()
    thumbnail = serializers.SerializerMethodField()

    def get_image(self, files) -> str:
        return default_storage.url(files["image"])

    def get_thumbnail(self, files) -> str:
        return default_storage.url(files["thumbnail"])


class PhotoSerializer(serializers.ModelSerializer):
    """Foto publicada."""

    image = serializers.SerializerMethodField(help_text="Hasta 2048 px por lado.")
    thumbnail = serializers.SerializerMethodField(help_text="Hasta 640 px por lado.")
    author = serializers.CharField(
        source="uploaded_by.profile.display_name",
        read_only=True,
        help_text="Vacío si la persona no eligió un nombre visible.",
    )
    likes = serializers.IntegerField(source="like_count", read_only=True)
    liked = serializers.BooleanField(read_only=True)
    mine = serializers.SerializerMethodField()

    class Meta:
        model = PlacePhoto
        fields = [
            "id",
            "image",
            "thumbnail",
            "width",
            "height",
            "author",
            "likes",
            "liked",
            "mine",
            "created_at",
        ]

    def get_image(self, photo) -> str:
        return photo.image.url

    def get_thumbnail(self, photo) -> str:
        return photo.thumbnail.url

    def get_mine(self, photo) -> bool:
        return photo.uploaded_by_id == self.context["request"].user.pk


class PhotoReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhotoReview
        fields = ["decision", "reason", "created_at"]
        read_only_fields = ["created_at"]


class PhotoPlaceSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()


class OwnPhotoSerializer(PhotoSerializer):
    """Foto vista por quien la subió, con el estado de su revisión."""

    place = PhotoPlaceSerializer(read_only=True)
    reviews = PhotoReviewSerializer(many=True, read_only=True)

    class Meta(PhotoSerializer.Meta):
        fields = [
            "id",
            "place",
            "image",
            "thumbnail",
            "width",
            "height",
            "status",
            "reviews",
            "created_at",
        ]


class PhotoUploadSerializer(serializers.Serializer):
    # El contenido se valida en images.py, antes de descomprimirlo.
    image = serializers.FileField(help_text="JPG, PNG o WebP de hasta 10 MB.")


class LikeSerializer(serializers.Serializer):
    likes = serializers.IntegerField()
    liked = serializers.BooleanField()


class PhotoReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhotoReport
        fields = ["reason", "details", "created_at"]
        read_only_fields = ["created_at"]


class ModerationPhotoSerializer(OwnPhotoSerializer):
    """Foto vista por moderadores."""

    reports = PhotoReportSerializer(many=True, read_only=True)

    class Meta(OwnPhotoSerializer.Meta):
        fields = [*OwnPhotoSerializer.Meta.fields, "author", "reports"]


class OwnPhotoQuerySerializer(serializers.Serializer):
    place = serializers.IntegerField(
        required=False, help_text="Solo las fotos de ese lugar."
    )


class ModerationPhotoQuerySerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[*PlacePhoto.Status.choices, ("reported", "Con reportes abiertos")],
        default=PlacePhoto.Status.PENDING,
    )
