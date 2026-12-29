"""Validación y copia limpia de las imágenes que suben las personas."""

from io import BytesIO

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 50_000_000
FORMATS = ["JPEG", "PNG", "WEBP"]
IMAGE_SIDE = 2048
THUMBNAIL_SIDE = 640


def _jpeg(image, side, icc_profile):
    copy = image.copy()
    copy.thumbnail((side, side), Image.Resampling.LANCZOS)
    output = BytesIO()
    copy.save(
        output, "JPEG", quality=85, optimize=True, icc_profile=icc_profile or None
    )
    return ContentFile(output.getvalue(), name="photo.jpg")


def process_photo(file):
    """Devuelve (imagen, miniatura) en JPEG, sin los datos ocultos del original.

    Las fotos de un teléfono suelen incluir dónde y cuándo se tomaron. Por eso
    nunca se guarda el archivo recibido, sino una copia nueva.
    """
    if file.size > MAX_BYTES:
        raise ValidationError("La foto pesa demasiado. El máximo es 10 MB.")
    try:
        image = Image.open(file, formats=FORMATS)
        # Se revisa antes de descomprimir: un archivo chico puede ser enorme.
        if image.width * image.height > MAX_PIXELS:
            raise ValidationError("La foto tiene demasiada resolución.")
        icc_profile = image.info.get("icc_profile") if image.mode == "RGB" else None
        image = ImageOps.exif_transpose(image)
        if image.has_transparency_data:
            image = image.convert("RGBA")
            background = Image.new("RGBA", image.size, "white")
            image = Image.alpha_composite(background, image)
        image = image.convert("RGB")
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError) as error:
        raise ValidationError(
            "No pudimos leer la foto. Usa un archivo JPG, PNG o WebP."
        ) from error
    # Pillow copia algunos de estos datos al guardar.
    image.info = {}
    return (
        _jpeg(image, IMAGE_SIDE, icc_profile),
        _jpeg(image, THUMBNAIL_SIDE, icc_profile),
    )
