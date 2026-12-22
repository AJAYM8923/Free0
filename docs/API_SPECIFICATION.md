# Free0 — API Specification

Base prefix for all application APIs: **`/api/v1/`**

Interactive OpenAPI documentation (when backend is running):
- OpenAPI 3 Schema: `GET /api/schema/`
- Swagger UI: `GET /api/docs/`

---

## Implemented Endpoints (Phase 1)

### `GET /api/v1/health/`
Public health-check endpoint verifying API availability and PostgreSQL connectivity.

- **Auth:** None (`AllowAny`)
- **200 OK (healthy):**
```json
{
  "status": "ok",
  "service": "Free0 API",
  "version": "v1",
  "database": "connected",
  "timestamp": "2026-12-22T04:10:00Z"
}
```
- **503 Service Unavailable (database unreachable):**
```json
{
  "status": "degraded",
  "service": "Free0 API",
  "version": "v1",
  "database": "disconnected",
  "timestamp": "2026-12-22T04:10:00Z"
}
```

---

## Implemented Endpoints (Phase 2)

### Authentication (`/api/v1/auth/`)
All public auth endpoints are rate-limited (`auth_register`: `10/h`, `auth_login`: `20/h`, `auth_refresh`: `60/h`, `auth_password_reset`: `5/h`).

- `POST /api/v1/auth/register/` — Creates `User` + `Profile`, returns `201 { user, tokens: { access, refresh } }`.
- `POST /api/v1/auth/login/` — Email/password login (case-insensitive email), returns `200 { user, tokens }` or `401`.
- `POST /api/v1/auth/refresh/` — Rotates refresh token and blacklists the previous token.
- `POST /api/v1/auth/logout/` *(Auth)* — Blacklists the provided `refresh` token.
- `POST /api/v1/auth/password-reset/` — Always returns generic `200` (prevents email enumeration); dispatches UID/token email (console backend in dev).
- `POST /api/v1/auth/password-reset-confirm/` — Verifies UID/token, updates password, and revokes all outstanding refresh tokens.

### Users (`/api/v1/users/`)
- `GET /api/v1/users/me/` *(Auth)* — Private account + profile fields for the signed-in user.
- `PATCH /api/v1/users/me/` *(Auth)* — Updates profile fields (`display_name`, `bio`, `city`, `locality`, `latitude`, `longitude`, `avatar_url`, `avatar_storage_id`). Account/privilege fields are read-only.
- `DELETE /api/v1/users/me/` *(Auth)* — Requires `{ password }`; deactivates, anonymizes PII, and revokes all refresh tokens.
- `GET /api/v1/users/{id}/` *(Auth)* — Strictly public fields only (`id`, `display_name`, `avatar_url`, `bio`, `city`, `locality`, `date_joined`, `average_rating`, `completed_exchanges_count`). Never exposes `email`, `latitude`, `longitude`, `avatar_storage_id`, `email_verified`, or `is_staff`.

---

## Implemented Endpoints (Phase 3)

### Categories (`/api/v1/categories/`)
- `GET /api/v1/categories/` — Public list of active categories ordered by `sort_order, name`.

### Listings & Discovery (`/api/v1/listings/`)
Public responses exclude `latitude`, `longitude`, `owner.email`, and `images[].storage_id`. Distances returned by `/nearby/` are rounded to 1 decimal place.

- `GET /api/v1/listings/` — Public paginated list of `AVAILABLE` listings (`page`, `page_size` max `50`). Supports:
  - `search` (`title`, `description`, `city`, `locality`)
  - `category` (UUID), `category_slug`, `listing_type` (`SWAP` | `GIVEAWAY`), `condition`, `city`
  - `ordering` (`created_at`, `-created_at`, `title`)
- `GET /api/v1/listings/nearby/` — Public paginated nearby listings (`lat`, `lon`, optional `radius_km` `0.5..500`, default `25`). Supports the same `search` and filter params; returns rounded `distance_km` sorted nearest-first.
- `POST /api/v1/listings/` *(Auth)* — Create a listing (`multipart/form-data` with up to 6 `images` or JSON). Validates JPG/JPEG/PNG/WEBP, 5 MB max each, Pillow integrity check.
- `GET /api/v1/listings/my/` *(Auth)* — Authenticated owner's non-removed listings (optional `?status=` filter).
- `GET /api/v1/listings/{id}/` — Public for `AVAILABLE`; owner may view own `INACTIVE`/`RESERVED`/`COMPLETED`.
- `PATCH /api/v1/listings/{id}/` *(Auth, Owner)* — Update listing fields or toggle status between `AVAILABLE` and `INACTIVE` only.
- `DELETE /api/v1/listings/{id}/` *(Auth, Owner)* — Soft-removes (`status=REMOVED`); rejects `RESERVED` listings.
- `POST /api/v1/listings/{id}/images/` *(Auth, Owner)* — Upload additional photo(s) up to 6 total.
- `DELETE /api/v1/listings/{id}/images/{image_id}/` *(Auth, Owner)* — Delete a single listing photo.

### Exchanges (`/api/v1/exchanges/`)
All endpoints require authentication; detail & transition endpoints enforce participant/role permissions and return `409 Conflict` on state conflicts.

- `POST /api/v1/exchanges/` — Create a swap or giveaway request (`requested_item`, optional `offered_item`, optional `message`).
- `GET /api/v1/exchanges/` — Caller's sent and received exchanges (optional `?status=`).
- `GET /api/v1/exchanges/sent/` — Caller's sent requests.
- `GET /api/v1/exchanges/received/` — Caller's received requests.
- `GET /api/v1/exchanges/{id}/` — Exchange detail (participants only).
- `POST /api/v1/exchanges/{id}/accept/` — Recipient accepts; atomically reserves item(s) and rejects conflicting pending requests.
- `POST /api/v1/exchanges/{id}/reject/` — Recipient rejects a pending request.
- `POST /api/v1/exchanges/{id}/cancel/` — Sender cancels `PENDING`; either participant cancels `ACCEPTED`/`AWAITING_CONFIRMATION` (releases reserved items back to `AVAILABLE`).
- `POST /api/v1/exchanges/{id}/complete/` — Idempotent confirmation; transitions to `COMPLETED` and completes items only after **both** participants confirm.
- `POST /api/v1/exchanges/{id}/dispute/` — Flags `ACCEPTED`/`AWAITING_CONFIRMATION` as `DISPUTED` (blocks automatic completion).

### Messaging (`/api/v1/conversations/`)
All endpoints require authentication and enforce exchange-participant permissions (`403` for unrelated users).

- `GET /api/v1/conversations/` — Caller's conversations ordered by `-updated_at` with `last_message_content`, `last_message_at`, and `unread_count` (single annotated query, zero N+1).
- `GET /api/v1/conversations/{id}/messages/` — Ordered thread messages; marks incoming unread messages read (`read_at`).
- `POST /api/v1/conversations/{id}/messages/` — Sends a text message (max 2000 chars) and creates a `NEW_MESSAGE` notification for the other participant.

### Notifications (`/api/v1/notifications/`)
- `GET /api/v1/notifications/` — Caller's paginated notifications (newest first).
- `GET /api/v1/notifications/unread-count/` — `{ unread_count }`.
- `POST /api/v1/notifications/{id}/read/` — Marks a single owned notification read (`404` for others).
- `POST /api/v1/notifications/read-all/` — Marks all caller notifications read.

### Wish Lists (`/api/v1/wishlists/`)
- `GET /api/v1/wishlists/` — Public list of active wish lists (`?search=`, `?category=`, `?mine=true` when authenticated).
- `POST /api/v1/wishlists/` *(Auth)* — Create a wanted-item post.
- `PATCH /api/v1/wishlists/{id}/` *(Auth, Owner)* — Update title, description, category, or `is_active`.
- `DELETE /api/v1/wishlists/{id}/` *(Auth, Owner)* — Delete owned wish list post.

### Reviews (`/api/v1/reviews/` & `/api/v1/users/{id}/reviews/`)
- `POST /api/v1/reviews/` *(Auth, Exchange Participant)* — Submit 1–5 rating + optional comment after a `COMPLETED` exchange. `reviewed_user` is derived server-side; one review per participant per exchange (`409` on duplicate or incomplete).
- `GET /api/v1/users/{id}/reviews/` *(Auth)* — Paginated reviews received by an active user.

### Safety & Moderation (`/api/v1/reports/`, `/api/v1/users/.../block/`)
- `POST /api/v1/reports/` *(Auth, throttled `15/h`)* — Report a listing and/or user (prevents self-reporting).
- `GET /api/v1/users/blocked/` *(Auth)* — List users blocked by the caller.
- `POST /api/v1/users/{id}/block/` *(Auth)* — Block another user (hides listings symmetrically and blocks new exchange requests/accepts and chat messages).
- `DELETE /api/v1/users/{id}/block/` *(Auth)* — Unblock a user.

*All MVP REST API endpoints are now implemented.*

### Exchanges (Phase 5)
- `POST /api/v1/exchanges/`
- `GET /api/v1/exchanges/`
- `GET /api/v1/exchanges/sent/`
- `GET /api/v1/exchanges/received/`
- `GET /api/v1/exchanges/{id}/`
- `POST /api/v1/exchanges/{id}/accept/`
- `POST /api/v1/exchanges/{id}/reject/`
- `POST /api/v1/exchanges/{id}/cancel/`
- `POST /api/v1/exchanges/{id}/complete/`

### Messaging (Phase 6)
- `GET /api/v1/conversations/`
- `GET /api/v1/conversations/{id}/messages/`
- `POST /api/v1/conversations/{id}/messages/`

### Community & Moderation (Phase 6–8)
- `GET /api/v1/wishlists/`
- `POST /api/v1/wishlists/`
- `PATCH /api/v1/wishlists/{id}/`
- `DELETE /api/v1/wishlists/{id}/`
- `POST /api/v1/reviews/`
- `GET /api/v1/users/{id}/reviews/`
- `GET /api/v1/notifications/`
- `POST /api/v1/notifications/{id}/read/`
- `POST /api/v1/reports/`
