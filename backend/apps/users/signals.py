"""Signals for automatic user profile provisioning."""
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Profile, User


@receiver(post_save, sender=User)
def ensure_user_profile(sender, instance: User, created: bool, **kwargs) -> None:
    """Guarantee every User has an associated Profile record."""
    if created:
        default_name = instance.email.split("@", 1)[0][:100] if instance.email else ""
        Profile.objects.get_or_create(
            user=instance,
            defaults={"display_name": default_name},
        )
