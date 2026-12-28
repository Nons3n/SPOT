from django.contrib.postgres.operations import TrigramExtension
from django.db import migrations

CATEGORIES = [
    ("Spot fotográfico", "spot-fotografico"),
    ("Cafetería", "cafeteria"),
    ("Exposición", "exposicion"),
    ("Museo", "museo"),
    ("Otra", "otra"),
]


def add_categories(apps, schema_editor):
    Category = apps.get_model("places", "Category")
    for name, slug in CATEGORIES:
        Category.objects.get_or_create(slug=slug, defaults={"name": name})


class Migration(migrations.Migration):
    dependencies = [("places", "0001_initial")]

    operations = [
        # Permite comparar nombres parecidos para detectar duplicados.
        TrigramExtension(),
        migrations.RunPython(add_categories, migrations.RunPython.noop),
    ]
