import shutil
import tempfile
from io import BytesIO

from django.contrib.gis.geos import Point
from django.core.cache import cache
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.cities.models import City
from apps.photos.models import PhotoReport, PlacePhoto
from apps.photos.services import review_photo
from apps.places.models import Place
from apps.users.models import User


def image_file(size=(80, 60), format="JPEG", mode="RGB", **options):
    output = BytesIO()
    Image.new(mode, size, "red").save(output, format, **options)
    return SimpleUploadedFile(f"casa-de-ana.{format.lower()}", output.getvalue())


class PhotoTestCase(TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        # Las pruebas nunca escriben junto a las fotos reales.
        folder = tempfile.mkdtemp()
        cls.addClassCleanup(shutil.rmtree, folder)
        cls.enterClassContext(override_settings(MEDIA_ROOT=folder))

    @classmethod
    def setUpTestData(cls):
        cls.ana = User.objects.create_user("ana", "ana@example.com")
        cls.beto = User.objects.create_user("beto", "beto@example.com")
        cls.moderator = User.objects.create_user(
            "mod", "mod@example.com", role=User.Role.MODERATOR
        )
        cls.place = cls.create_place("Mirador", "approved")

    @classmethod
    def create_place(cls, name, status, by=None):
        return Place.objects.create(
            name=name,
            description="Lugar de prueba",
            location=Point(-70.644, -33.44, srid=4326),
            city=City.objects.get(slug="santiago"),
            status=status,
            proposed_by=by,
        )

    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def upload(self, file=None, place=None, user=None):
        self.client.force_authenticate(user or self.ana)
        url = reverse("place-photos", args=[(place or self.place).pk])
        return self.client.post(url, {"image": file or image_file()})

    def photo(self, *, approved=True, user=None, place=None):
        response = self.upload(user=user, place=place)
        self.assertEqual(response.status_code, 201, response.content)
        photo = PlacePhoto.objects.get(pk=response.json()["id"])
        if approved:
            review_photo(photo=photo, reviewer=self.moderator, decision="approve")
            photo.refresh_from_db()
        return photo

    def gallery(self, user=None):
        self.client.force_authenticate(user)
        response = self.client.get(reverse("place-photos", args=[self.place.pk]))
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()["results"]


class UploadTests(PhotoTestCase):
    def test_new_photo_waits_for_review(self):
        response = self.upload()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["status"], "pending")
        self.assertEqual(self.gallery(), [])

    def test_upload_requires_an_account(self):
        url = reverse("place-photos", args=[self.place.pk])

        response = self.client.post(url, {"image": image_file()})

        self.assertIn(response.status_code, [401, 403])
        self.assertEqual(PlacePhoto.objects.count(), 0)

    def test_hidden_data_and_original_name_are_removed(self):
        exif = Image.Exif()
        exif[0x010F] = "Marca"
        exif.get_ifd(0x8825)[1] = "S"

        photo = self.photo_from(image_file(exif=exif, comment=b"secreto"))

        for file in (photo.image, photo.thumbnail):
            self.assertNotIn("ana", file.name)
            with Image.open(file) as saved:
                self.assertEqual(dict(saved.getexif()), {})
                self.assertNotIn("comment", saved.info)

    def test_rotation_is_applied_and_size_is_limited(self):
        exif = Image.Exif()
        exif[0x0112] = 6  # La cámara guardó la foto girada.

        photo = self.photo_from(image_file(size=(3000, 1500), exif=exif))

        self.assertEqual((photo.width, photo.height), (1024, 2048))
        with Image.open(photo.thumbnail) as thumbnail:
            self.assertEqual(thumbnail.size, (320, 640))

    def test_transparent_png_gets_a_white_background(self):
        file = BytesIO()
        Image.new("RGBA", (20, 20), (0, 0, 0, 0)).save(file, "PNG")

        photo = self.photo_from(SimpleUploadedFile("a.png", file.getvalue()))

        with Image.open(photo.image) as saved:
            self.assertEqual(saved.format, "JPEG")
            self.assertGreater(min(saved.getpixel((10, 10))), 250)

    def test_invalid_files_are_rejected(self):
        truncated = SimpleUploadedFile("a.jpg", image_file().read()[:300])
        files = {
            "texto": SimpleUploadedFile("a.jpg", b"<script>alert(1)</script>"),
            "cortada": truncated,
            "gif": image_file(format="GIF"),
            "resolución": image_file(size=(10_000, 6_000), mode="L", format="PNG"),
            "peso": SimpleUploadedFile("a.jpg", b"0" * (10 * 1024 * 1024 + 1)),
        }
        for name, file in files.items():
            with self.subTest(name):
                response = self.upload(file)
                self.assertEqual(response.status_code, 400)
                self.assertIn("image", response.json())
        self.assertEqual(PlacePhoto.objects.count(), 0)

    def test_only_the_author_adds_photos_to_a_proposal(self):
        proposal = self.create_place("Propuesta", "pending", by=self.ana)

        self.assertEqual(self.upload(place=proposal).status_code, 201)
        self.assertEqual(
            self.upload(place=proposal, user=self.beto).status_code, 404
        )

    def test_rejected_proposal_does_not_accept_photos(self):
        proposal = self.create_place("Propuesta", "rejected", by=self.ana)

        self.assertEqual(self.upload(place=proposal).status_code, 404)

    def photo_from(self, file):
        response = self.upload(file)
        self.assertEqual(response.status_code, 201, response.content)
        return PlacePhoto.objects.get(pk=response.json()["id"])


class GalleryTests(PhotoTestCase):
    def like(self, photo, user, method="put"):
        self.client.force_authenticate(user)
        return getattr(self.client, method)(reverse("photo-like", args=[photo.pk]))

    def test_like_counts_once_per_person(self):
        photo = self.photo()

        self.like(photo, self.beto)
        response = self.like(photo, self.beto)

        self.assertEqual(response.json(), {"likes": 1, "liked": True})
        response = self.like(photo, self.beto, "delete")
        self.assertEqual(response.json(), {"likes": 0, "liked": False})

    def test_gallery_shows_most_liked_first(self):
        first, second = self.photo(), self.photo()
        self.like(second, self.beto)

        photos = self.gallery(self.beto)

        self.assertEqual([p["id"] for p in photos], [second.pk, first.pk])
        self.assertEqual([p["liked"] for p in photos], [True, False])
        self.assertFalse(self.gallery()[0]["liked"])
        self.assertTrue(self.gallery(self.ana)[0]["mine"])

    def test_unpublished_photo_cannot_be_liked_or_reported(self):
        photo = self.photo(approved=False)

        self.assertEqual(self.like(photo, self.beto).status_code, 404)
        response = self.client.post(
            reverse("photo-report", args=[photo.pk]), {"reason": "other"}
        )
        self.assertEqual(response.status_code, 404)

    def test_most_liked_photo_is_the_cover(self):
        url = reverse("place", args=[self.place.pk])
        self.photo(approved=False)
        self.assertIsNone(self.client.get(url).json()["cover"])

        self.photo()
        popular = self.photo()
        self.like(popular, self.beto)

        expected = {"image": popular.image.url, "thumbnail": popular.thumbnail.url}
        self.assertEqual(self.client.get(url).json()["cover"], expected)
        listed = self.client.get(reverse("places")).json()["results"]
        self.assertEqual(listed[0]["cover"], expected)

    def test_photos_of_a_hidden_place_are_not_public(self):
        photo = self.photo()
        Place.objects.filter(pk=self.place.pk).update(status="rejected")

        response = self.client.get(reverse("place-photos", args=[self.place.pk]))

        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.like(photo, self.beto).status_code, 404)


class OwnPhotoTests(PhotoTestCase):
    def test_deleting_own_photo_removes_its_files(self):
        photo = self.photo()
        names = [photo.image.name, photo.thumbnail.name]
        url = reverse("own-photo", args=[photo.pk])

        self.client.force_authenticate(self.beto)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertTrue(all(default_storage.exists(name) for name in names))

        self.client.force_authenticate(self.ana)
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertFalse(any(default_storage.exists(name) for name in names))

    def test_own_list_shows_status_and_reason(self):
        photo = self.photo(approved=False)
        self.photo(user=self.beto)
        review_photo(
            photo=photo, reviewer=self.moderator, decision="reject", reason="Borrosa"
        )
        self.client.force_authenticate(self.ana)

        response = self.client.get(reverse("own-photos"), {"place": self.place.pk})

        (own,) = response.json()["results"]
        self.assertEqual(own["status"], "rejected")
        self.assertEqual(own["reviews"][0]["reason"], "Borrosa")


class ModerationTests(PhotoTestCase):
    def report(self, photo, user, **data):
        self.client.force_authenticate(user)
        return self.client.post(
            reverse("photo-report", args=[photo.pk]), {"reason": "privacy", **data}
        )

    def review(self, photo, **data):
        self.client.force_authenticate(self.moderator)
        url = reverse("moderation-photo-review", args=[photo.pk])
        return self.client.post(url, data)

    def queue(self, status):
        self.client.force_authenticate(self.moderator)
        response = self.client.get(reverse("moderation-photos"), {"status": status})
        return [photo["id"] for photo in response.json()["results"]]

    def test_only_moderators_can_review(self):
        photo = self.photo(approved=False)
        self.client.force_authenticate(self.ana)

        response = self.client.post(
            reverse("moderation-photo-review", args=[photo.pk]),
            {"decision": "approve"},
        )

        self.assertEqual(response.status_code, 403)
        response = self.client.get(reverse("moderation-photos"))
        self.assertEqual(response.status_code, 403)

    def test_approving_publishes_and_records_who_decided(self):
        photo = self.photo(approved=False)
        self.assertEqual(self.queue("pending"), [photo.pk])

        self.assertEqual(self.review(photo, decision="approve").status_code, 200)

        self.assertEqual(photo.reviews.get().reviewer, self.moderator)
        self.assertEqual(len(self.gallery()), 1)
        self.assertEqual(self.review(photo, decision="approve").status_code, 400)

    def test_rejecting_requires_a_reason(self):
        photo = self.photo(approved=False)

        response = self.review(photo, decision="reject")

        self.assertEqual(response.status_code, 400)
        self.assertIn("reason", response.json())

    def test_report_is_accepted_once_and_does_not_hide_the_photo(self):
        photo = self.photo()

        self.assertEqual(self.report(photo, self.beto).status_code, 201)
        self.assertEqual(self.report(photo, self.beto).status_code, 400)

        self.assertEqual(self.queue("reported"), [photo.pk])
        self.assertEqual(len(self.gallery()), 1)

    def test_keeping_a_photo_resolves_its_reports(self):
        photo = self.photo()
        self.report(photo, self.beto)

        self.assertEqual(self.review(photo, decision="approve").status_code, 200)

        self.assertEqual(self.queue("reported"), [])
        self.assertEqual(
            PhotoReport.objects.get().resolved_by, photo.reviews.first()
        )

    def test_rejecting_a_reported_photo_hides_it(self):
        photo = self.photo()
        self.report(photo, self.beto)

        self.review(photo, decision="reject", reason="Muestra a una persona")

        self.assertEqual(self.gallery(), [])
        self.assertEqual(self.queue("reported"), [])
