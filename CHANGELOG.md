# Changelog

All notable changes to Free0 will be documented in this file.

## [0.1.0-beta.1] — Deployment Preparation (2026-12-22)

### Added
- **Backend production hosting:** Gunicorn (`--workers 1 --threads 4 --timeout 120`), WhiteNoise (`CompressedManifestStaticFilesStorage`), `backend/build.sh`, `render.yaml`, idempotent `seed_categories` management command, and `SECURE_REDIRECT_EXEMPT` for `/api/v1/health/`.
- **Persistent media storage:** Cloudinary adapter (`backend/apps/listings/media.py`) with local dev fallback, automatic optimization, rollback cleanup on failure, and `REQUIRE_CLOUDINARY=True` guard in production.
- **Profile picture upload (`AUD-006`):** `POST/DELETE /api/v1/users/me/avatar/` endpoint with ownership/type/size validation and post-commit cleanup; avatar picker UI integrated in `mobile/app/(app)/edit-profile.tsx`.
- **HTTPS email delivery (`AUD-003`):** `BrevoHTTPSBackend` and `ResendHTTPSBackend` (`backend/common/email_backends.py`) for hosts blocking outbound SMTP (Render Free blocks ports 25/465/587), plus `PASSWORD_RESET_TIMEOUT = 3600`.
- **Error monitoring:** Sentry integration for Django (`backend/common/sentry.py`) and React Native (`mobile/services/sentry.ts`) with strict PII/secret scrubbing and zero tracing/profiling/replay.
- **Mobile release config & UX:** `mobile/eas.json` (`preview` APK + `production` AAB), `android.versionCode: 1`, `expo-splash-screen` plugin, strict release HTTPS URL validation, 60s cold-start timeout, transient-error token preservation, and `NetworkStatusBanner` (`AUD-004`, `AUD-005`, `AUD-010`, `AUD-011`).
- **Regression tests & deployment docs:** `backend/tests/test_deployment_prep.py` (11 new tests; 51/51 total passing) plus `PRODUCTION_READINESS.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_CONFIGURATION.md`, `TEST_PLAN.md`, `TEST_RESULTS.md`, `BUG_TRACKER.md`, `RELEASE_CHECKLIST.md`, `MONITORING_GUIDE.md`, and `ROLLBACK_GUIDE.md`.

### Changed
- Optimized `mobile/assets/welcome-art.png` (`2.18 MB` → `470 KB`) and switched `mobile/app/_layout.tsx` to import only the 4 used DM Sans font weights (`AUD-008`).
- Updated `mobile/app.json` theme colors to `#FCFBF7` background and `#006548` adaptive icon background (`AUD-010`).

### Security
- Upgraded `Pillow` from `12.3.0` to `13.0.0`, eliminating 42 of 43 `pip-audit` vulnerabilities (`AUD-007`).
- Removed `avatar_url` and `avatar_storage_id` from `PATCH /api/v1/users/me/` to prevent arbitrary URL or storage ID injection.
- Documented all 17 build-time `npm audit` advisories (`AUD-009`) and 1 unreachable upstream Pillow advisory (`CVE-2026-137940`).

## [Unreleased] — Phase 8: Safety, Moderation & Quality

### Added
- `apps.moderation` (`Report`, `BlockedUser`) with DB constraints and Django Admin moderation actions (resolve, dismiss, hide reported listings, suspend users & revoke JWT tokens).
- Endpoints: `POST /api/v1/reports/` (rate-limited `15/h`), `GET /api/v1/users/blocked/`, `POST/DELETE /api/v1/users/{id}/block/`.
- Symmetric blocking enforced across listing discovery/nearby, exchange create/accept, and chat messaging, plus anti-spam throttle on `POST /api/v1/exchanges/` (`30/h`).
- Mobile `ReportModal`, **Report Listing / Block User** controls on listing details, and **Blocked Users** screen under **Settings**.
- Backend tests (`backend/tests/test_moderation.py`) and clean `manage.py check --deploy` audit.

## [Unreleased] — Phase 7: Community (Wish Lists, Ratings & Reviews)

### Added
- `apps.wishlists` (`WishList`) with CRUD endpoints, owner-only permissions, category/search/`?mine=true` filters, and Django Admin.
- `apps.reviews` (`Review`) with DB constraints (unique per exchange+reviewer, rating `1..5`, no self-review), server-derived `reviewed_user`, `COMPLETED`-only guard, and `GET /api/v1/users/{id}/reviews/`.
- Live `average_rating` wired into `MeSerializer` and `PublicUserSerializer`, plus `REVIEW_REMINDER` notifications dispatched when an exchange completes.
- Backend tests (`backend/tests/test_community.py`).
- Mobile Wish Lists screens (`wishlists/index.tsx`, `wishlists/create.tsx`), User Reviews screen (`reviews/[userId].tsx`), inline star-rating modal on completed exchanges, and **Wish Lists** / **My Reviews** links on **Profile**.

## [Unreleased] — Phase 6: Communication (Messaging & In-App Notifications)

### Added
- `apps.chats` (`Conversation`, `Message`) with participant-only permissions, read-receipt tracking, single-query annotated unread counts & last-message preview, and REST endpoints under `/api/v1/conversations/`.
- `apps.notifications` (`Notification`) wired into all exchange status transitions and new messages, with list, unread-count, mark-read, and mark-all-read endpoints under `/api/v1/notifications/`.
- Exchange accept now auto-creates the exchange's `Conversation` and exposes `conversation_id` on `ExchangeReadSerializer`.
- Mobile updated to the exact 5-tab Free0 bottom bar (**Home**, **Explore**, **List Item**, **Chats**, **Profile**), with **My Listings** moved cleanly under **Profile**.
- Added chat thread screen (`chat/[id].tsx`, 5s polling + read ticks), notifications screen (`notifications.tsx`), unread bell badge on **Home**, and **Open Chat** CTA on Exchange Details.

## [Unreleased] — Phase 5: Exchange Engine

### Added
- `apps.exchanges` app with `ExchangeRequest` model, DB check constraints, partial unique index preventing duplicate active requests, Django Admin, and migration `0001_initial`.
- Deadlock-free atomic service layer (`apps/exchanges/services.py`) locking `Listing` rows ascending by UUID before `ExchangeRequest`, auto-rejecting conflicting pending requests, releasing items on cancellation, idempotent dual-confirmation completion, and dispute blocking.
- Real `completed_exchanges_count` wired into `MeSerializer` and `PublicUserSerializer`.
- Exchange workflow, validation, authorization, and real multi-threaded PostgreSQL concurrency tests (`backend/tests/test_exchanges.py`).
- Mobile exchange screens (`exchange/index.tsx`, `exchange/request/[listingId].tsx`, `exchange/[id].tsx`), `ExchangeStatusBadge`, real **Request Swap / Giveaway** CTAs on listing details, and **Exchange Requests** shortcuts on **My Items** and **Profile**.

## [Unreleased] — Phase 4: Item Discovery

### Added
- Bounded pagination (`common/pagination.py`, max `page_size=50`), `django-filter` `ListingFilter`, search/ordering on `GET /api/v1/listings/`, and `GET /api/v1/listings/nearby/` powered by PostgreSQL bounding-box + clamped Haversine (`apps/listings/geo.py`) returning privacy-rounded `distance_km`.
- Backend discovery tests (`backend/tests/test_discovery.py`).
- Mobile `expo-location` helper rounding device coordinates to ~1.1 km grid (`services/location.ts`), **Explore** tab (debounced search, Nearby toggle, Filters modal sheet, infinite scrolling), upgraded **Home** feed (city pill, search prompt, category rail, Swap/Giveaway chips, infinite scroll), optional approximate location attachment on **List Item**, and rounded distance display on `ListingCard`.

## [Unreleased] — Phase 3: Categories & Item Listings

### Added
- `apps.categories` app with `Category` model, Django Admin, idempotent seed migration (`0002_seed_categories`) for 11 MVP categories, and `GET /api/v1/categories/`.
- `apps.listings` app with `Listing` and `ListingImage` models, DB constraints/indexes, Pillow-based upload validator & storage adapter (`media.py`), object-level ownership permissions, service layer (`services.py`), soft removal, and `/api/v1/listings/` CRUD + image upload/delete endpoints.
- Backend tests for categories, multipart image uploads, spoofed/oversized image rejection, `RENTAL` rejection, privacy guarantees, ownership guards, status transitions, and soft delete (**27/27 tests passing**).
- Mobile: `expo-image-picker`, cross-platform `FormData` upload support (native + web), bottom tabs (**Home**, **List Item**, **My Items**, **Profile**), `ListingCard`, `ListingPhotoPicker`, listing detail screen, and edit listing screen with photo add/delete.

## [Unreleased] — Phase 2: Authentication & Profiles

### Added
- `apps.users.Profile` model (UUID PK, approximate location fields with lat/lon DB check constraints), auto-provision signal, Django Admin inline, and migration `0002_profile`.
- Auth service layer (`apps/users/services.py`) and rate-limited endpoints: `register`, `login`, `refresh`, `logout`, `password-reset`, `password-reset-confirm`.
- User endpoints: `GET/PATCH/DELETE /api/v1/users/me/` (with password confirmation + anonymization on delete) and `GET /api/v1/users/{id}/` (public fields only).
- Mobile auth foundation: `expo-secure-store` token storage, Axios Bearer + single-flight refresh interceptor, minimal Zustand auth store, TanStack Query, React Hook Form + Zod validation, reusable UI primitives, and `(auth)` / `(app)` screens (Welcome, Login, Register, Forgot/Reset Password, Signed-in Home, Edit Profile, Settings with logout & account deletion confirmation).
- Comprehensive backend pytest tests for auth, rate limiting, password reset revocation, profile privacy, and account deletion.

## [Unreleased] — Phase 1: Project Foundation

### Added
- Initialized Git repository and root project structure (`backend/`, `mobile/`, `docs/`).
- Added permanent agent guidelines (`AGENTS.md`) and full MVP documentation in `docs/`.
- Initialized Django 5.2 LTS backend with split settings (`base`, `development`, `production`), environment-based PostgreSQL configuration, custom email-based UUID `users.User` model, Django Admin registration, DRF, Simple JWT (with token blacklist), DRF Spectacular OpenAPI/Swagger, and `GET /api/v1/health/`.
- Initialized React Native + Expo + TypeScript mobile app with Expo Router, centralized Free0 design tokens, Axios API client, and a minimal welcome screen displaying dev-only backend connectivity status.
- Added initial automated tests for backend health check and custom user model.
