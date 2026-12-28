from allauth.account.models import EmailAddress
from django.contrib.auth.models import AnonymousUser
from django.db import IntegrityError, transaction
from django.test import RequestFactory, TestCase

from apps.users.models import User
from apps.users.permissions import IsAdministrator, IsModerator


class UserTests(TestCase):
    def test_new_account_gets_profile_and_basic_role(self):
        user = User.objects.create_user("ana", "ana@example.com", first_name="Ana")

        self.assertEqual(user.role, User.Role.USER)
        self.assertEqual(user.profile.display_name, "Ana")

    def test_email_is_unique_ignoring_case(self):
        User.objects.create_user("ana", "ana@example.com")

        with self.assertRaises(IntegrityError), transaction.atomic():
            User.objects.create_user("otra", "ANA@example.com")

    def test_superuser_is_administrator_with_verified_email(self):
        user = User.objects.create_superuser("jefa", "Jefa@example.com", "x")

        self.assertEqual(user.role, User.Role.ADMIN)
        self.assertTrue(
            EmailAddress.objects.filter(
                user=user, email="jefa@example.com", verified=True
            ).exists()
        )


class PermissionTests(TestCase):
    def allowed(self, permission, user):
        request = RequestFactory().get("/")
        request.user = user
        return permission().has_permission(request, None)

    def test_roles(self):
        cases = {
            User.Role.USER: (False, False),
            User.Role.MODERATOR: (True, False),
            User.Role.ADMIN: (True, True),
        }
        for role, expected in cases.items():
            with self.subTest(role=role):
                user = User.objects.create_user(role, role=role)
                self.assertEqual(
                    (
                        self.allowed(IsModerator, user),
                        self.allowed(IsAdministrator, user),
                    ),
                    expected,
                )

    def test_anonymous_is_rejected(self):
        self.assertFalse(self.allowed(IsModerator, AnonymousUser()))
        self.assertFalse(self.allowed(IsAdministrator, AnonymousUser()))
