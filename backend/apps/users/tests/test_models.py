from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.users.models import User


class UserTests(TestCase):
    def test_is_the_project_user_model(self):
        self.assertIs(get_user_model(), User)

    def test_password_is_stored_hashed(self):
        user = User.objects.create_user("ana", password="clave-de-prueba-123")

        self.assertNotEqual(user.password, "clave-de-prueba-123")
        self.assertTrue(user.check_password("clave-de-prueba-123"))
