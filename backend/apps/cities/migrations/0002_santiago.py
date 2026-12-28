from django.contrib.gis.geos import Point
from django.db import migrations


def add_santiago(apps, schema_editor):
    apps.get_model("cities", "City").objects.get_or_create(
        slug="santiago",
        defaults={
            "name": "Santiago",
            "center": Point(-70.6505, -33.4378, srid=4326),
            "radius_km": 40,
        },
    )


class Migration(migrations.Migration):
    dependencies = [("cities", "0001_initial")]

    operations = [migrations.RunPython(add_santiago, migrations.RunPython.noop)]
