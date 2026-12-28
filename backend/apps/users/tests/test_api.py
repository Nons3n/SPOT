import re
from unittest.mock import patch

from allauth.socialaccount.models import SocialAccount
from allauth.socialaccount.providers.oauth2.client import OAuth2Error
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings

from apps.users.models import User

AUTH = "/api/auth/app/v1"
PASSWORD = "Mirador-Santa-Lucia-7"
CLIENT_ID = "prueba.apps.googleusercontent.com"


class ApiTestCase(TestCase):
    def setUp(self):
        # Los límites de intentos se guardan en caché.
        cache.clear()

    def call(self, method, path, data=None, token=None):
        headers = {"X-Session-Token": token} if token else {}
        if data is None:
            return getattr(self.client, method)(path, headers=headers)
        return getattr(self.client, method)(
            path, data, content_type="application/json", headers=headers
        )

    def code_from_last_email(self):
        lines = mail.outbox[-1].body.splitlines()
        return next(x.strip() for x in lines if re.fullmatch(r"\s*[A-Z0-9-]{6,}\s*", x))

    def sign_up(self, email="ana@example.com"):
        """Crea una cuenta y devuelve el token, con el correo sin verificar."""
        response = self.call(
            "post", f"{AUTH}/auth/signup", {"email": email, "password": PASSWORD}
        )
        self.assertEqual(response.status_code, 401, response.content)
        return response.json()["meta"]["session_token"]

    def verified_token(self, email="ana@example.com"):
        token = self.sign_up(email)
        response = self.call(
            "post",
            f"{AUTH}/auth/email/verify",
            {"key": self.code_from_last_email()},
            token,
        )
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()["meta"].get("session_token", token)

    def log_in(self, password=PASSWORD, email="ana@example.com"):
        return self.call(
            "post", f"{AUTH}/auth/login", {"email": email, "password": password}
        )


class EmailAccountTests(ApiTestCase):
    def test_sign_up_verify_and_use_api(self):
        token = self.verified_token()

        response = self.call("get", "/api/me/", token=token)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["email"], "ana@example.com")
        self.assertEqual(response.json()["role"], "user")

    def test_unverified_account_cannot_use_api(self):
        token = self.sign_up()

        self.assertEqual(self.call("get", "/api/me/", token=token).status_code, 401)

    def test_log_in_and_out(self):
        self.verified_token()
        self.assertEqual(self.log_in("incorrecta").status_code, 400)

        response = self.log_in()
        self.assertEqual(response.status_code, 200)
        token = response.json()["meta"]["session_token"]
        self.assertEqual(self.call("get", "/api/me/", token=token).status_code, 200)

        self.call("delete", f"{AUTH}/auth/session", token=token)
        self.assertEqual(self.call("get", "/api/me/", token=token).status_code, 401)

    def test_weak_password_is_rejected(self):
        response = self.call(
            "post",
            f"{AUTH}/auth/signup",
            {"email": "ana@example.com", "password": "12345678"},
        )
        self.assertEqual(response.status_code, 400)

    def test_sign_up_does_not_reveal_existing_account(self):
        self.verified_token()
        cache.clear()  # Solo se envía un correo cada 10 segundos.
        self.sign_up()

        self.assertEqual(User.objects.count(), 1)
        self.assertIn("ya existe una", mail.outbox[-1].body)

    def test_reset_for_unknown_email_looks_the_same(self):
        response = self.call(
            "post", f"{AUTH}/auth/password/request", {"email": "nadie@example.com"}
        )

        self.assertEqual(response.status_code, 401)
        self.assertIn("no hay ninguna cuenta", mail.outbox[-1].body)

    def test_reset_password(self):
        self.verified_token()
        response = self.call(
            "post", f"{AUTH}/auth/password/request", {"email": "ana@example.com"}
        )
        token = response.json()["meta"]["session_token"]
        new_password = "Cerro-San-Cristobal-9"
        self.call(
            "post",
            f"{AUTH}/auth/password/reset",
            {"key": self.code_from_last_email(), "password": new_password},
            token,
        )

        self.assertEqual(self.log_in().status_code, 400)
        self.assertEqual(self.log_in(new_password).status_code, 200)


class MeTests(ApiTestCase):
    def test_requires_login(self):
        self.assertEqual(self.call("get", "/api/me/").status_code, 401)

    def test_only_profile_can_change(self):
        token = self.verified_token()

        response = self.call(
            "patch",
            "/api/me/",
            {
                "display_name": "Ana",
                "bio": "Me gustan los miradores",
                "role": "admin",
                "email": "otra@example.com",
            },
            token,
        )

        self.assertEqual(response.status_code, 200)
        user = User.objects.get()
        self.assertEqual(user.profile.display_name, "Ana")
        self.assertEqual(user.role, User.Role.USER)
        self.assertEqual(user.email, "ana@example.com")


@override_settings(
    SOCIALACCOUNT_PROVIDERS={
        "google": {"APPS": [{"client_id": CLIENT_ID, "secret": ""}]}
    }
)
class GoogleTests(ApiTestCase):
    """Reemplaza solo la verificación de la firma de Google."""

    def google(self, email="ana@example.com", verified=True, error=None):
        identity = {
            "sub": "1234567890",
            "email": email,
            "email_verified": verified,
            "given_name": "Ana",
            "family_name": "Rojas",
        }
        with patch(
            "allauth.socialaccount.providers.google.views._verify_and_decode",
            return_value=identity,
            side_effect=error,
        ):
            return self.call(
                "post",
                f"{AUTH}/auth/provider/token",
                {
                    "provider": "google",
                    "process": "login",
                    "token": {"client_id": CLIENT_ID, "id_token": "token"},
                },
            )

    def test_creates_account_with_name(self):
        response = self.google()

        self.assertEqual(response.status_code, 200, response.content)
        token = response.json()["meta"]["session_token"]
        me = self.call("get", "/api/me/", token=token).json()
        self.assertEqual(me["display_name"], "Ana Rojas")

    def test_enters_same_account_twice(self):
        self.google()
        self.assertEqual(self.google().status_code, 200)
        self.assertEqual(User.objects.count(), 1)

    def test_links_to_existing_account_and_keeps_password(self):
        self.verified_token()

        self.assertEqual(self.google().status_code, 200)
        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(SocialAccount.objects.count(), 1)
        self.assertEqual(self.log_in().status_code, 200)

    def test_unverified_password_stops_working(self):
        """Nadie puede reservar una cuenta con el correo de otra persona."""
        self.sign_up()
        cache.clear()

        # La cuenta existe sin verificar: se pide un código enviado al correo.
        response = self.google()
        self.assertEqual(response.status_code, 401)
        self.assertEqual(self.log_in().status_code, 400)

        token = response.json()["meta"]["session_token"]
        response = self.call(
            "post",
            f"{AUTH}/auth/email/verify",
            {"key": self.code_from_last_email()},
            token,
        )
        self.assertEqual(response.status_code, 200)

    def test_email_not_verified_by_google_does_not_open_account(self):
        self.verified_token()

        self.assertNotEqual(self.google(verified=False).status_code, 200)
        self.assertEqual(SocialAccount.objects.count(), 0)

    def test_invalid_token_is_rejected(self):
        response = self.google(error=OAuth2Error("firma inválida"))

        self.assertEqual(response.status_code, 400)
        self.assertEqual(User.objects.count(), 0)
