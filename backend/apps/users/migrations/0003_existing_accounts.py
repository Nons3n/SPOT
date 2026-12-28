from django.db import migrations


def complete_existing_accounts(apps, schema_editor):
    """Da perfil a las cuentas previas y rol de administrador a los superusuarios."""
    User = apps.get_model("users", "User")
    UserProfile = apps.get_model("users", "UserProfile")
    EmailAddress = apps.get_model("account", "EmailAddress")

    for user in User.objects.filter(profile__isnull=True):
        name = f"{user.first_name} {user.last_name}".strip()
        UserProfile.objects.create(user=user, display_name=name[:80])

    for user in User.objects.filter(is_superuser=True):
        user.role = "admin"
        user.save(update_fields=["role"])
        if user.email and not EmailAddress.objects.filter(user=user).exists():
            EmailAddress.objects.create(
                user=user, email=user.email.lower(), verified=True, primary=True
            )


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0002_roles_and_profiles"),
        ("account", "0009_emailaddress_unique_primary_email"),
    ]

    operations = [
        migrations.RunPython(complete_existing_accounts, migrations.RunPython.noop)
    ]
