"""Notification creation and read-state helpers."""
import uuid

from .models import Notification, NotificationType


def create_notification(
    *,
    user_id: uuid.UUID,
    notification_type: NotificationType | str,
    title: str,
    message: str,
    related_resource_id: uuid.UUID | None = None,
) -> Notification:
    return Notification.objects.create(
        user_id=user_id,
        notification_type=notification_type,
        title=title[:120],
        message=message[:500],
        related_resource_id=related_resource_id,
    )
