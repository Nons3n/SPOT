from rest_framework.permissions import BasePermission


class IsModerator(BasePermission):
    """Moderadores y administradores."""

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_moderator)


class IsAdministrator(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_administrator)
