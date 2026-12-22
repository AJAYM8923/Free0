# Free0 — System Architecture

## Overview

Free0 uses a **modular monolithic** architecture inside a single Git repository containing:
- `backend/`: Django + DRF REST API backend
- `mobile/`: React Native (Expo) + TypeScript mobile application
- `docs/`: Living technical and project documentation

```text
[ Mobile App (Expo / RN / TS) ]
            │
            │ JSON over HTTPS (/api/v1/)
            ▼
[ Django 5.2 LTS + DRF Backend ]
  ├── config/settings/{base,development,production}.py
  ├── common/         (shared utilities, health check, exceptions)
  └── apps/
      ├── users/      (Phase 1: custom User; Phase 2: Profile, Auth)
      ├── categories/ (Phase 3)
      ├── listings/   (Phase 3–4)
      ├── exchanges/  (Phase 5)
      ├── chats/      (Phase 6)
      ├── notifications/ (Phase 6)
      ├── wishlists/  (Phase 7)
      ├── reviews/    (Phase 7)
      └── moderation/ (Phase 8)
            │
      ┌─────┴──────────┐
      ▼                ▼
[ PostgreSQL ]   [ Cloudinary (Phase 9) ]
```

## Key Architectural Principles

1. **Incremental Modularity:** Only create apps and files needed for the current phase; no empty placeholders.
2. **Versioned APIs:** All app endpoints use `/api/v1/`. OpenAPI schema lives at `/api/schema/` and Swagger UI at `/api/docs/`.
3. **Service Layer:** Keep validation in serializers and multi-step business logic (especially reservations and status transitions) in dedicated service functions/classes.
4. **Concurrency Safety:** Use `transaction.atomic()` and row-level locking (`select_for_update()`) in PostgreSQL when reserving or updating listings/exchanges.
5. **Privacy by Design:** Never expose exact residential addresses or raw coordinates in public API responses. Store only approximate locality/city publicly and use PostgreSQL distance calculations on the server.
6. **Media Storage:** Never store binary image blobs in PostgreSQL; store external URLs and storage IDs (local `MEDIA_ROOT` only if needed during early local dev, Cloudinary for hosted MVP).
7. **State Separation (Mobile):** Server state via TanStack Query; minimal client-side state (e.g., auth session flag, UI prefs) via Zustand; auth tokens exclusively in `expo-secure-store`.
8. **Environment-Driven Config:** Separate `development` and `production` settings inheriting from `base.py`, configured via `.env` (never committed).

## Security Baseline

- Custom UUID email-based `users.User` with Django password hashing.
- Short-lived JWT access tokens + rotated & blacklisted refresh tokens.
- Object-level permissions for ownership, conversations, and exchange participants.
- Strict CORS and `ALLOWED_HOSTS` rules (production refuses `DEBUG=True` and requires real secrets).
- Rate limiting on sensitive endpoints (introduced with Auth in Phase 2).
- Upload validation for MIME type, extension, file integrity (Pillow), and size.
