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

## Planned Endpoints (Future Phases)

### Users (Phase 8)
- `POST /api/v1/users/{id}/block/`
- `DELETE /api/v1/users/{id}/block/`

### Categories & Listings (Phase 3–4)
- `GET /api/v1/categories/`
- `GET /api/v1/listings/`
- `POST /api/v1/listings/`
- `GET /api/v1/listings/nearby/`
- `GET /api/v1/listings/my/`
- `GET /api/v1/listings/{id}/`
- `PATCH /api/v1/listings/{id}/`
- `DELETE /api/v1/listings/{id}/`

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
