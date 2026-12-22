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

## Planned Endpoints (Future Phases)

### Authentication (Phase 2)
- `POST /api/v1/auth/register/`
- `POST /api/v1/auth/login/`
- `POST /api/v1/auth/refresh/`
- `POST /api/v1/auth/logout/`
- `POST /api/v1/auth/password-reset/`
- `POST /api/v1/auth/password-reset-confirm/`

### Users (Phase 2 / Phase 8)
- `GET /api/v1/users/me/`
- `PATCH /api/v1/users/me/`
- `DELETE /api/v1/users/me/`
- `GET /api/v1/users/{id}/`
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
