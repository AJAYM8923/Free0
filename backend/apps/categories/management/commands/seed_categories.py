"""Idempotent management command to verify/seed initial MVP categories."""
from django.core.management.base import BaseCommand

from apps.categories.models import Category
from apps.categories.seed_data import INITIAL_CATEGORIES


class Command(BaseCommand):
    help = "Idempotently seed or verify the 11 initial Free0 item categories."

    def handle(self, *args, **options) -> None:
        created_count = 0
        for name, slug, icon, sort_order in INITIAL_CATEGORIES:
            _, created = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "icon": icon,
                    "sort_order": sort_order,
                    "is_active": True,
                },
            )
            if created:
                created_count += 1
        self.stdout.write(
            self.style.SUCCESS(
                f"Categories verified ({len(INITIAL_CATEGORIES)} total, {created_count} created)."
            )
        )
