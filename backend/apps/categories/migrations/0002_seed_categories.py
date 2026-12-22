"""Seed initial MVP item categories."""
from django.db import migrations

INITIAL_CATEGORIES = [
    ("Electronics", "electronics", "phone-portrait-outline", 1),
    ("Books", "books", "book-outline", 2),
    ("Furniture", "furniture", "bed-outline", 3),
    ("Clothing", "clothing", "shirt-outline", 4),
    ("Sports equipment", "sports-equipment", "football-outline", 5),
    ("Musical instruments", "musical-instruments", "musical-notes-outline", 6),
    ("Home and kitchen", "home-and-kitchen", "home-outline", 7),
    ("Tools", "tools", "construct-outline", 8),
    ("Toys", "toys", "game-controller-outline", 9),
    ("Vehicles and accessories", "vehicles-and-accessories", "bicycle-outline", 10),
    ("Others", "others", "grid-outline", 11),
]


def seed_categories(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    for name, slug, icon, sort_order in INITIAL_CATEGORIES:
        Category.objects.update_or_create(
            slug=slug,
            defaults={
                "name": name,
                "icon": icon,
                "sort_order": sort_order,
                "is_active": True,
            },
        )


def unseed_categories(apps, schema_editor):
    # No-op reverse to avoid removing categories referenced by listings.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("categories", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_categories, reverse_code=unseed_categories),
    ]
