# Free0 — Database Schema

All models use **PostgreSQL**, **UTC timezone-aware timestamps**, and **UUID primary keys** for public-facing resource identifiers.

## Status Legend

- **Phase 1–8 (Implemented):** `User`, `Profile`, `Category`, `Listing`, `ListingImage`, `ExchangeRequest`, `Conversation`, `Message`, `Notification`, `WishList`, `Review`, `Report`, `BlockedUser`
- **All planned MVP tables implemented.**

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

### `exchanges_exchange_request` (Phase 5 — Implemented)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | UUID | PK, default `uuid.uuid4`, non-editable |
| `sender` / `receiver` | FK → `User` | `PROTECT`, check `sender != receiver` |
| `requested_item` | FK → `Listing` | `PROTECT` |
| `offered_item` | FK → `Listing` | `PROTECT`, nullable for `GIVEAWAY`; check matches `request_type` and `!= requested_item` |
| `request_type` | CharField (20) | `SWAP\|GIVEAWAY` (derived server-side from `requested_item`) |
| `status` | CharField (30) | `PENDING\|ACCEPTED\|REJECTED\|CANCELLED\|AWAITING_CONFIRMATION\|COMPLETED\|DISPUTED` |
| `message` / `dispute_reason` | TextField (1000) | Optional |
| `sender_confirmed_at`, `receiver_confirmed_at`, `accepted_at`, `completed_at` | DateTimeField | Nullable UTC timestamps |
| `created_at` / `updated_at` | DateTimeField | UTC timestamps |

*Partial unique index:* `(sender, requested_item)` where `status IN ('PENDING', 'ACCEPTED', 'AWAITING_CONFIRMATION')`.

### `chats_conversation` & `chats_message` (Phase 6 — Implemented)
- `Conversation`: `id (UUID)`, `exchange_request (OneToOne -> ExchangeRequest, CASCADE)`, `created_at`, `updated_at`.
- `Message`: `id (UUID)`, `conversation (FK -> Conversation, CASCADE)`, `sender (FK -> User, PROTECT)`, `content (2000)`, `read_at (nullable UTC)`, `created_at`. Indexed on `(conversation, created_at)` and `(conversation, read_at)`.

### `notifications_notification` (Phase 6 — Implemented)
`id (UUID)`, `user (FK -> User, CASCADE)`, `notification_type`, `title (120)`, `message (500)`, `related_resource_id (UUID, nullable, indexed)`, `is_read (indexed)`, `created_at`. Indexed on `(user, is_read, -created_at)`.

### `wishlists_wishlist` (Phase 7 — Implemented)
`id (UUID)`, `user (FK -> User, CASCADE)`, `category (FK -> Category, PROTECT)`, `title (120)`, `description (1000)`, `is_active (indexed)`, `created_at`, `updated_at`. Indexed on `(is_active, category, -created_at)`.

### `reviews_review` (Phase 7 — Implemented)
`id (UUID)`, `exchange_request (FK -> ExchangeRequest, PROTECT)`, `reviewer (FK -> User, PROTECT)`, `reviewed_user (FK -> User, PROTECT)`, `rating (1..5)`, `comment (1000)`, `created_at`.
*Constraints:* Unique `(exchange_request, reviewer)`, check `rating BETWEEN 1 AND 5`, check `reviewer != reviewed_user`.

### `moderation_report` & `moderation_blocked_user` (Phase 8 — Implemented)
- `Report`: `id (UUID)`, `reporter (FK -> User, PROTECT)`, `reported_user (FK -> User, SET_NULL, nullable)`, `reported_listing (FK -> Listing, SET_NULL, nullable)`, `reason`, `description (1000)`, `status (OPEN|UNDER_REVIEW|RESOLVED|DISMISSED)`, `created_at`, `resolved_at`. Check `reported_user IS NOT NULL OR reported_listing IS NOT NULL`.
- `BlockedUser`: `id (UUID)`, `blocker (FK -> User, CASCADE)`, `blocked_user (FK -> User, CASCADE)`, `created_at`. Unique `(blocker, blocked_user)`, check `blocker != blocked_user`.
