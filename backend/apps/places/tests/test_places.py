from django.contrib.gis.geos import Point
from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.cities.models import City
from apps.places.models import Category, Place, PlaceReview
from apps.users.models import User

APPROVED = Place.Status.APPROVED


class PlaceTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.city = City.objects.get(slug="santiago")
        cls.ana = User.objects.create_user("ana", "ana@example.com")
        cls.beto = User.objects.create_user("beto", "beto@example.com")
        cls.moderator = User.objects.create_user(
            "mod", "mod@example.com", role=User.Role.MODERATOR
        )

    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def place(self, name, lat, lng, *categories, status=APPROVED, by=None):
        place = Place.objects.create(
            name=name,
            description="Lugar de prueba",
            location=Point(lng, lat, srid=4326),
            city=self.city,
            status=status,
            proposed_by=by,
        )
        place.categories.set(Category.objects.filter(slug__in=categories))
        return place


class ExploreTests(PlaceTestCase):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.cafe = cls.place(
            cls, "Café del Cerro", -33.4400, -70.6440, "cafeteria", "spot-fotografico"
        )
        cls.museum = cls.place(cls, "Museo Central", -33.4360, -70.6500, "museo")
        cls.lookout = cls.place(
            cls, "Mirador Norte", -33.4250, -70.6330, "spot-fotografico"
        )
        cls.hidden = cls.place(
            cls, "Sin revisar", -33.4361, -70.6501, "museo", status="pending"
        )

    def names(self, **params):
        response = self.client.get(reverse("places"), params)
        self.assertEqual(response.status_code, 200, response.content)
        return [place["name"] for place in response.json()["results"]]

    def test_only_approved_places_are_public(self):
        self.assertCountEqual(
            self.names(), ["Café del Cerro", "Museo Central", "Mirador Norte"]
        )
        self.assertEqual(
            self.client.get(reverse("place", args=[self.cafe.pk])).status_code, 200
        )
        self.assertEqual(
            self.client.get(reverse("place", args=[self.hidden.pk])).status_code, 404
        )

    def test_categories_add_results_without_repeating(self):
        self.assertCountEqual(
            self.names(categories="cafeteria,spot-fotografico"),
            ["Café del Cerro", "Mirador Norte"],
        )
        self.assertEqual(self.names(categories="cafeteria"), ["Café del Cerro"])

    def test_near_orders_by_distance_and_radius_limits(self):
        near = "-33.4361,-70.6500"

        self.assertEqual(
            self.names(near=near), ["Museo Central", "Café del Cerro", "Mirador Norte"]
        )
        self.assertEqual(self.names(near=near, radius=100), ["Museo Central"])

    def test_distance_is_in_meters(self):
        response = self.client.get(reverse("places"), {"near": "-33.4361,-70.6500"})

        self.assertAlmostEqual(response.json()["results"][0]["distance_m"], 11, delta=1)

    def test_map_area(self):
        self.assertCountEqual(
            self.names(bbox="-33.45,-70.66,-33.43,-70.64"),
            ["Café del Cerro", "Museo Central"],
        )

    def test_search_and_filters_combine(self):
        self.assertEqual(self.names(search="mirador"), ["Mirador Norte"])
        self.assertEqual(self.names(search="mirador", categories="museo"), [])

    def test_invalid_filters(self):
        for params in (
            {"near": "aqui"},
            {"near": "nan,nan"},
            {"near": "95,0"},
            {"radius": 100},
            {"bbox": "-33.43,-70.66,-33.45,-70.64"},
        ):
            with self.subTest(params=params):
                response = self.client.get(reverse("places"), params)
                self.assertEqual(response.status_code, 400)


class ProposalTests(PlaceTestCase):
    data = {
        "name": "Café Nuevo",
        "description": "Buen café y buena luz.",
        "location": {"lat": -33.4400, "lng": -70.6440},
        "categories": ["cafeteria", "spot-fotografico"],
    }

    def propose(self, **changes):
        self.client.force_authenticate(self.ana)
        return self.client.post(
            reverse("proposals"), {**self.data, **changes}, format="json"
        )

    def test_requires_login(self):
        response = self.client.post(reverse("proposals"), self.data, format="json")

        self.assertEqual(response.status_code, 401)

    def test_proposal_is_pending_and_gets_its_city(self):
        response = self.propose(status="approved")

        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["status"], "pending")
        self.assertEqual(response.json()["city"], "santiago")
        self.assertEqual(Place.objects.get().proposed_by, self.ana)

    def test_invalid_proposals(self):
        for changes in (
            {"categories": []},
            {"categories": ["no-existe"]},
            {"location": {"lat": -33.0472, "lng": -71.6127}},
            {"location": {"lat": 200, "lng": 0}},
            {"location": "aquí"},
            {"name": ""},
        ):
            with self.subTest(changes=changes):
                self.assertEqual(self.propose(**changes).status_code, 400)

    def test_warns_about_published_duplicates_only(self):
        self.place("Cafe Nuevo", -33.4401, -70.6441, "cafeteria")
        self.place("Café Nuevo 2", -33.4401, -70.6441, "cafeteria", status="pending")
        self.place("Museo Lejano", -33.4408, -70.6448, "museo")

        duplicates = self.propose().json()["possible_duplicates"]

        self.assertEqual([place["name"] for place in duplicates], ["Cafe Nuevo"])

    def test_only_owner_can_see_and_edit(self):
        url = reverse("proposal", args=[self.propose().json()["id"]])
        self.client.force_authenticate(self.beto)

        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, {"name": "X"}).status_code, 404)

    def test_correction_returns_to_the_queue(self):
        place = self.place(
            "Café", -33.44, -70.644, "cafeteria", status="changes_requested", by=self.ana
        )
        self.client.force_authenticate(self.ana)

        response = self.client.patch(
            reverse("proposal", args=[place.pk]), {"name": "Café Real"}, format="json"
        )

        self.assertEqual(response.json()["status"], "pending")
        self.assertEqual(response.json()["name"], "Café Real")

    def test_approved_place_cannot_be_edited(self):
        place = self.place("Café", -33.44, -70.644, "cafeteria", by=self.ana)
        self.client.force_authenticate(self.ana)

        response = self.client.patch(
            reverse("proposal", args=[place.pk]), {"name": "Otro"}, format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_daily_limit(self):
        for _ in range(20):
            self.assertEqual(self.propose().status_code, 201)

        self.assertEqual(self.propose().status_code, 429)


class ModerationTests(PlaceTestCase):
    def setUp(self):
        super().setUp()
        self.pending = self.place(
            "Café", -33.44, -70.644, "cafeteria", status="pending", by=self.ana
        )
        self.url = reverse("moderation-place-review", args=[self.pending.pk])

    def test_regular_users_cannot_moderate(self):
        self.client.force_authenticate(self.ana)

        response = self.client.post(self.url, {"decision": "approve"})
        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            self.client.get(reverse("moderation-places")).status_code, 403
        )

    def test_approve_publishes_and_records_who(self):
        self.client.force_authenticate(self.moderator)

        response = self.client.post(self.url, {"decision": "approve"})

        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(Place.objects.public().filter(pk=self.pending.pk).exists())
        review = PlaceReview.objects.get()
        self.assertEqual(review.reviewer, self.moderator)
        self.assertIsNotNone(review.created_at)

    def test_rejecting_requires_a_reason(self):
        self.client.force_authenticate(self.moderator)

        response = self.client.post(self.url, {"decision": "reject"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("reason", response.json())

        response = self.client.post(
            self.url, {"decision": "reject", "reason": "No existe"}
        )
        self.assertEqual(response.json()["status"], "rejected")

    def test_cannot_approve_twice(self):
        self.client.force_authenticate(self.moderator)
        self.client.post(self.url, {"decision": "approve"})

        response = self.client.post(self.url, {"decision": "approve"})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(PlaceReview.objects.count(), 1)

    def test_queue_shows_pending_and_unpublished_duplicates(self):
        self.place("Café", -33.4401, -70.6441, status="pending", by=self.beto)
        self.client.force_authenticate(self.moderator)

        results = self.client.get(reverse("moderation-places")).json()["results"]

        self.assertEqual(len(results), 2)
        self.assertEqual(len(results[0]["possible_duplicates"]), 1)

    def test_review_from_admin(self):
        admin = User.objects.create_superuser("jefa", "jefa@example.com", "x")
        self.client.force_login(admin)
        url = reverse("admin:places_place_change", args=[self.pending.pk])
        self.assertEqual(self.client.get(url).status_code, 200)
        form = {
            "name": "Café",
            "description": "Lugar de prueba",
            "location": "SRID=4326;POINT(-70.644 -33.44)",
            "city": self.city.pk,
            "categories": [self.pending.categories.get().pk],
            "reviews-TOTAL_FORMS": 1,
            "reviews-INITIAL_FORMS": 0,
            "reviews-0-place": self.pending.pk,
        }

        response = self.client.post(url, {**form, "reviews-0-decision": "reject"})
        self.assertContains(response, "Explica el motivo")

        response = self.client.post(url, {**form, "reviews-0-decision": "approve"})
        self.assertEqual(response.status_code, 302)
        self.pending.refresh_from_db()
        self.assertEqual(self.pending.status, APPROVED)
        self.assertEqual(PlaceReview.objects.get().reviewer, admin)
