"""Business logic helpers for blocking and reporting."""
import uuid

from django.contrib.auth import get_user_model
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError

from .models import BlockedUser, Report

User = get_user_model()


def get_blocked_user_ids_for(user) -> set[uuid.UUID]:
    """Return symmetric set of user IDs blocked by or blocking `user`."""
    if not user or not user.is_authenticated:
        return set()
    pairs = BlockedUser.objects.filter(
        Q(blocker_id=user.id) | Q(blocked_user_id=user.id)
    ).values_list("blocker_id", "blocked_user_id")
    blocked_ids: set[uuid.UUID] = set()
    for blocker_id, blocked_id in pairs:
        blocked_ids.add(blocked_id if blocker_id == user.id else blocker_id)
    return blocked_ids


def is_blocked_between(user_a_id: uuid.UUID, user_b_id: uuid.UUID) -> bool:
    """Return True if either user has blocked the other."""
    return BlockedUser.objects.filter(
        Q(blocker_id=user_a_id, blocked_user_id=user_b_id)
        | Q(blocker_id=user_b_id, blocked_user_id=user_a_id)
    ).exists()


def block_user(*, blocker, target_user_id: uuid.UUID) -> BlockedUser:
    if blocker.id == target_user_id:
        raise ValidationError({"user": "You cannot block yourself."})
    target = get_object_or_404(User, pk=target_user_id, is_active=True)
    record, _ = BlockedUser.objects.get_or_create(
        blocker=blocker,
        blocked_user=target,
    )
    return record


def unblock_user(*, blocker, target_user_id: uuid.UUID) -> None:
    BlockedUser.objects.filter(
        blocker=blocker,
        blocked_user_id=target_user_id,
    ).delete()


def create_report(
    *,
    reporter,
    reported_user=None,
    reported_listing=None,
    reason: str,
    description: str = "",
) -> Report:
    if reported_user is None and reported_listing is None:
        raise ValidationError(
            {"detail": "Specify either a reported user or a reported listing."}
        )
    if reported_user is not None and reported_user.id == reporter.id:
        raise ValidationError({"reported_user": "You cannot report yourself."})
    if reported_listing is not None and reported_listing.owner_id == reporter.id:
        raise ValidationError({"reported_listing": "You cannot report your own listing."})

    return Report.objects.create(
        reporter=reporter,
        reported_user=reported_user,
        reported_listing=reported_listing,
        reason=reason,
        description=description.strip(),
    )
