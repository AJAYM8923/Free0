# Free0 — Database Schema

All models use **PostgreSQL**, **UTC timezone-aware timestamps**, and **UUID primary keys** for public-facing resource identifiers.

## Status Legend

- **Phase 1–3 (Implemented):** `User`, `Profile`, `Category`, `Listing`, `ListingImage`
- **Future Phases (Planned Spec):** `ExchangeRequest`, `WishList`, `Conversation`, `Message`, `Review`, `Notification`, `Report`, `BlockedUser`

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

### `categories_category` (Phase 3 — Implemented)
Admin-managed item category, seeded with 11 MVP categories via `categories.0002_seed_categories`.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `name` | CharField (100) | Unique |
| `slug` | SlugField (120) | Unique, indexed |
| `icon` | CharField (50) | Ionicons name |
| `sort_order` | PositiveSmallIntegerField | Display order |
| `is_active` | BooleanField | Indexed, default `True` |
| `created_at` / `updated_at` | DateTimeField | UTC timestamps |

### `listings_listing` (Phase 3 — Implemented)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `owner` | FK → `User` | `PROTECT`, `related_name="listings"` |
| `category` | FK → `Category` | `PROTECT`, `related_name="listings"` |
| `title` | CharField (120) | Indexed |
| `description` | TextField (2000) | Required |
| `condition` | CharField (20) | `BRAND_NEW\|LIKE_NEW\|GOOD\|FAIR\|POOR` |
| `listing_type` | CharField (20) | `SWAP\|GIVEAWAY` (no rental in MVP) |
| `status` | CharField (20) | `AVAILABLE\|RESERVED\|COMPLETED\|INACTIVE\|REMOVED`, default `AVAILABLE` |
| `city` / `locality` | CharField (100) | Approximate public location |
| `latitude` / `longitude` | DecimalField (9,6) | Nullable, range check constraints (never exposed publicly) |
| `created_at` / `updated_at` | DateTimeField | UTC timestamps |

*Indexes:* `(status, -created_at)`, `(category, status)`, `(listing_type, status)`, `(owner, status)`.

### `listings_listing_image` (Phase 3 — Implemented)
Stores image URLs and storage IDs only (no binary blobs in PostgreSQL).

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `listing` | FK → `Listing` | `CASCADE`, `related_name="images"` |
| `image_url` | URLField (500) | Public URL |
| `storage_id` | CharField (255) | Internal storage identifier (never exposed publicly) |
| `display_order` | PositiveSmallIntegerField | Default `0` |
| `created_at` | DateTimeField | UTC timestamp |

---

## Planned Models (Future Phases)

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
