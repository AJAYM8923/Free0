# Free0 — Development Progress

## Current Phase

**Phase 6 — Communication (Messaging & In-App Notifications)** (implemented and verified; interactive two-user chat walkthrough pending manual run)

## Completed Phases

### Phase 1 — Project Foundation ✅
- Git repo, docs, Django 5.2 LTS + DRF + Simple JWT (`token_blacklist`) + DRF Spectacular + PostgreSQL (`16/main`)
- Custom UUID email-based `users.User` model, `GET /api/v1/health/`, OpenAPI/Swagger

### Phase 2 — Authentication & User Profiles ✅
- `apps.users.Profile`, rate-limited auth endpoints, `users/me/` (`GET`/`PATCH`/`DELETE`), public `users/{id}/`
- Mobile `expo-secure-store`, single-flight Axios refresh interceptor, Zustand + TanStack Query + RHF + Zod, web testing support

### Phase 3 — Categories & Item Listings ✅
- `apps.categories` (11 seeded MVP categories), `apps.listings` (`Listing`, `ListingImage`), Pillow image validation & storage adapter, CRUD + soft delete

### Phase 4 — Item Discovery ✅
- Bounded pagination, `ListingFilter`, search/ordering, PostgreSQL Haversine `GET /api/v1/listings/nearby/`, **Explore** tab, filters modal, upgraded **Home** feed

### Phase 5 — Exchange Engine ✅
- `apps.exchanges` (`ExchangeRequest`), DB check constraints + partial unique active request index, deadlock-free `Listing → ExchangeRequest` lock ordering (ADR-015), concurrency tests

### Phase 6 — Communication (Messaging & In-App Notifications) ✅
- [x] `apps.notifications` app (`Notification`), Django Admin, migration `0001_initial`, `GET /api/v1/notifications/`, `/unread-count/`, `/read-all/`, `/{id}/read/`
- [x] `apps.chats` app (`Conversation`, `Message`), Django Admin, migration `0001_initial`, single-query annotated `GET /api/v1/conversations/` (`last_message_*`, `unread_count`), `GET/POST /api/v1/conversations/{id}/messages/` with participant-only permissions and automatic read-receipt updates
- [x] Exchange lifecycle wiring: auto-creates `Conversation` on `accept`, exposes `conversation_id` on `ExchangeReadSerializer`, and dispatches notifications for `REQUESTED`, `ACCEPTED`, `REJECTED` (including auto-rejected conflicts), `CANCELLED`, `COMPLETED`, `DISPUTED`, and `NEW_MESSAGE`
- [x] Backend tests (`backend/tests/test_chats_notifications.py`) verifying permissions, read receipts, unread counts, and notification ownership
- [x] Mobile bottom tabs updated to exact 5-tab spec: **Home**, **Explore**, **List Item**, **Chats**, **Profile** (moved **My Listings** cleanly to `app/(app)/my-listings.tsx` linked from **Profile**)
- [x] Mobile screens: `(tabs)/chats.tsx` (15s polling), `chat/[id].tsx` (5s polling, read ticks, keyboard-aware composer), `notifications.tsx` (mark-read / mark-all-read + deep link), unread bell badge on **Home**, and **Open Chat** CTA on Exchange Details
- [x] Updated `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, `DECISIONS.md` (ADR-016), and `CHANGELOG.md`

## Verification & Test Results

### Passed
- `manage.py migrate` — applied `chats.0001_initial` and `notifications.0001_initial` cleanly on PostgreSQL
- `manage.py check` — `System check identified no issues (0 silenced).`
- `manage.py spectacular --validate --fail-on-warn` — exited 0 (no warnings)
- Full backend `pytest` suite — **36 passed in 99.66s**
- `cd mobile && npm run typecheck` (`tsc --noEmit`) — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform web` — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform android` — bundled 1,416 modules to Hermes bytecode (`4.3MB`), exited 0

### Unverified (Manual Interactive Testing)
- Two-account browser/Android walkthrough: accept exchange → open chat → send/receive messages with polling → verify read checkmarks and notification bell badge.

## Next Development Tasks (Phase 7 — After Approval)

- `wishlists` app: `WishList` model + CRUD endpoints (`/api/v1/wishlists/`)
- `reviews` app: `Review` model (1–5 rating, unique `(exchange_request, reviewer)`, completed exchanges only, participant-only), `POST /api/v1/reviews/`, `GET /api/v1/users/{id}/reviews/`
- Wire real `average_rating` into `MeSerializer` and `PublicUserSerializer`, plus `REVIEW_REMINDER` notifications on exchange completion
- Mobile: Wish Lists screens and Leave Review / User Reviews screens
