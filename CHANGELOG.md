# Changelog

All notable changes to Free0 will be documented in this file.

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
