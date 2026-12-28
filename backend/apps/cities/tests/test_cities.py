from django.contrib.gis.geos import Point
from django.test import TestCase
from django.urls import reverse

from apps.cities.models import City

PLAZA_DE_ARMAS = Point(-70.6505, -33.4378, srid=4326)
VALPARAISO = Point(-71.6127, -33.0472, srid=4326)


class CityTests(TestCase):
    def test_santiago_is_listed_without_login(self):
        response = self.client.get(reverse("cities"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual([city["slug"] for city in response.json()], ["santiago"])

    def test_covering(self):
        self.assertEqual(City.objects.covering(PLAZA_DE_ARMAS).slug, "santiago")
        self.assertIsNone(City.objects.covering(VALPARAISO))

    def test_inactive_city_is_ignored(self):
        City.objects.update(is_active=False)

        self.assertIsNone(City.objects.covering(PLAZA_DE_ARMAS))
        self.assertEqual(self.client.get(reverse("cities")).json(), [])
