# Free0 — Database Schema

All models use **PostgreSQL**, **UTC timezone-aware timestamps**, and **UUID primary keys** for public-facing resource identifiers.

## Status Legend

- **Phase 1–2 (Implemented):** `User`, `Profile`
- **Future Phases (Planned Spec):** `Category`, `Listing`, `ListingImage`, `ExchangeRequest`, `WishList`, `Conversation`, `Message`, `Review`, `Notification`, `Report`, `BlockedUser`

---

## Implemented Models

### `users_user` (Phase 1)
Custom Django user model (`AUTH_USER_MODEL = "users.User"`).

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `email` | EmailField (254) | Unique, indexed, `USERNAME_FIELD` |
| `password` | CharField | Django password hash |
| `is_active` | BooleanField | Default `True` |
| `is_staff` | BooleanField | Default `False` |
| `is_superuser` | BooleanField | Default `False` |
| `email_verified` | BooleanField | Default `False` |
| `date_joined` | DateTimeField | Default `timezone.now` (UTC) |
| `updated_at` | DateTimeField | `auto_now=True` |

### `users_profile` (Phase 2 — Implemented)
Auto-provisioned for every `User` via `post_save` signal (`apps/users/signals.py`).

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `user` | OneToOne → `User` | `CASCADE`, `related_name="profile"` |
| `display_name` | CharField (100) | Blank allowed at signal creation; min 2 chars on API |
| `avatar_url` | URLField (500) | Blank allowed |
| `avatar_storage_id` | CharField (255) | Blank allowed (private) |
| `bio` | TextField (500) | Blank allowed |
| `city` | CharField (100) | Indexed, blank allowed |
| `locality` | CharField (100) | Blank allowed |
| `latitude` | DecimalField (9,6) | Nullable, check `-90..90` (never exposed publicly) |
| `longitude` | DecimalField (9,6) | Nullable, check `-180..180` (never exposed publicly) |
| `created_at` / `updated_at` | DateTimeField | UTC timestamps |

---

## Planned Models (Future Phases)

### `Category` (Phase 3)
`id (UUID)`, `name (unique)`, `slug (unique)`, `icon`, `is_active`, `created_at`, `updated_at`.

### `Listing` (Phase 3)
`id (UUID)`, `owner (FK -> User)`, `category (FK -> Category)`, `title`, `description`, `condition (BRAND_NEW|LIKE_NEW|GOOD|FAIR|POOR)`, `listing_type (SWAP|GIVEAWAY)`, `status (AVAILABLE|RESERVED|COMPLETED|INACTIVE|REMOVED)`, `city`, `locality`, `latitude`, `longitude`, `created_at`, `updated_at`.

### `ListingImage` (Phase 3)
`id (UUID)`, `listing (FK -> Listing)`, `image_url`, `storage_id`, `display_order`, `created_at`.

### `ExchangeRequest` (Phase 5)
`id (UUID)`, `sender (FK -> User)`, `receiver (FK -> User)`, `offered_item (FK -> Listing, nullable for GIVEAWAY)`, `requested_item (FK -> Listing)`, `request_type (SWAP|GIVEAWAY)`, `status (PENDING|ACCEPTED|REJECTED|CANCELLED|AWAITING_CONFIRMATION|COMPLETED|DISPUTED)`, `message`, `sender_confirmed_at`, `receiver_confirmed_at`, `accepted_at`, `completed_at`, `created_at`, `updated_at`.

*Constraints:* Check constraints preventing self-requests, enforcing `offered_item` presence iff `request_type == SWAP`, partial unique indexes to prevent duplicate active requests. Preserve history on listing removal (use `PROTECT` or soft-removal status rather than cascading delete).

### `Conversation` & `Message` (Phase 6)
- `Conversation`: `id (UUID)`, `exchange_request (OneToOne -> ExchangeRequest)`, `created_at`, `updated_at`.
- `Message`: `id (UUID)`, `conversation (FK -> Conversation)`, `sender (FK -> User)`, `content`, `read_at`, `created_at`.

### `Notification` (Phase 6)
`id (UUID)`, `user (FK -> User)`, `notification_type`, `title`, `message`, `related_resource_id (UUID, nullable)`, `is_read`, `created_at`.

### `WishList` (Phase 7)
`id (UUID)`, `user (FK -> User)`, `title`, `description`, `category (FK -> Category)`, `is_active`, `created_at`, `updated_at`.

### `Review` (Phase 7)
`id (UUID)`, `exchange_request (FK -> ExchangeRequest)`, `reviewer (FK -> User)`, `reviewed_user (FK -> User)`, `rating (1..5)`, `comment`, `created_at`.
*Constraint:* Unique `(exchange_request, reviewer)`, check `rating BETWEEN 1 AND 5`, check `reviewer != reviewed_user`.

### `Report` & `BlockedUser` (Phase 8)
- `Report`: `id (UUID)`, `reporter (FK -> User)`, `reported_user (FK -> User, nullable)`, `reported_listing (FK -> Listing, nullable)`, `reason`, `description`, `status`, `created_at`, `resolved_at`.
- `BlockedUser`: `id (UUID)`, `blocker (FK -> User)`, `blocked_user (FK -> User)`, `created_at`. Unique `(blocker, blocked_user)`, check `blocker != blocked_user`.
