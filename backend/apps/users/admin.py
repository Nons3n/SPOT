from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import User, UserProfile


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ["username", "email", "role", "is_active", "is_staff"]
    list_filter = ["role", *DjangoUserAdmin.list_filter]
    fieldsets = [*DjangoUserAdmin.fieldsets, ("SPOT", {"fields": ["role"]})]

    def get_inlines(self, request, obj):
        # Al crear una cuenta, el perfil se crea solo.
        return [UserProfileInline] if obj else []
