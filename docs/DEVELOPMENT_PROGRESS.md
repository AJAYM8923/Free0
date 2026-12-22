# Free0 — Development Progress

## Current Phase

**Phase 5 — Exchange Engine** (implemented and verified; interactive two-user UI test pending manual run)

## Completed Phases

### Phase 1 — Project Foundation ✅
- Git repo, docs, Django 5.2 LTS + DRF + Simple JWT (`token_blacklist`) + DRF Spectacular + PostgreSQL (`16/main`)
- Custom UUID email-based `users.User` model, `GET /api/v1/health/`, OpenAPI/Swagger
- Expo SDK 58 + TypeScript + Expo Router + theme tokens + Axios API client

### Phase 2 — Authentication & User Profiles ✅
- `apps.users.Profile`, auto-provision signal, Django Admin inline, rate-limited auth endpoints, `users/me/` (`GET`/`PATCH`/`DELETE`), public `users/{id}/`
- Mobile `expo-secure-store` persistence, single-flight Axios refresh interceptor, Zustand auth store, TanStack Query, RHF + Zod, reusable UI primitives, auth & profile screens
- Web testing support (`react-dom@19.3.0`, `react-native-web@0.22.0`, cross-platform logout `Modal`)

### Phase 3 — Categories & Item Listings ✅
- `apps.categories` app with 11 seeded MVP categories and `GET /api/v1/categories/`
- `apps.listings` app (`Listing`, `ListingImage`), Pillow image validation & storage adapter, ownership permissions, soft removal, CRUD + image endpoints
- Mobile `expo-image-picker`, cross-platform `FormData` upload, bottom tabs, listing detail & edit screens

### Phase 4 — Item Discovery ✅
- Bounded pagination (`common/pagination.py`), `ListingFilter`, search/ordering, PostgreSQL bounding-box + clamped Haversine `GET /api/v1/listings/nearby/`
- Mobile `expo-location` (~1.1 km rounded grid), **Explore** tab, filters modal, upgraded **Home** feed, rounded distance badges

### Phase 5 — Exchange Engine ✅
- [x] `apps.exchanges` app: `ExchangeRequest` model with `on_delete=PROTECT` FKs, check constraints (`exchange_no_self_request`, `exchange_offered_matches_type`, `exchange_no_same_item_swap`), partial unique constraint (`exchange_unique_active_request`), Django Admin, migration `0001_initial` applied to PostgreSQL
- [x] Deadlock-free atomic service layer (`apps/exchanges/services.py`): deterministic `Listing (ascending UUID) → ExchangeRequest` lock order using `select_for_update(of=("self",))` (ADR-015)
- [x] Full business rules: server-derived `request_type`, ownership validation, auto-rejecting conflicting pending requests on accept, cancellation releasing reserved items back to `AVAILABLE`, idempotent dual-confirmation completion, and dispute blocking
- [x] Endpoints: `POST/GET /api/v1/exchanges/`, `/sent/`, `/received/`, `/{id}/`, `/{id}/accept/`, `/reject/`, `/cancel/`, `/complete/`, `/dispute/`
- [x] Live `completed_exchanges_count` wired into `MeSerializer` and `PublicUserSerializer`
- [x] Backend tests (`backend/tests/test_exchanges.py`) including a multi-threaded PostgreSQL concurrency test that caught and verified fixing a lock-order inversion deadlock
- [x] Mobile: `services/exchanges.ts`, `ExchangeStatusBadge`, `exchange/index.tsx`, `exchange/request/[listingId].tsx`, `exchange/[id].tsx`, real **Request Swap / Giveaway** CTA on `listing/[id].tsx`, and **Exchange Requests** shortcuts on **My Items** and **Profile**
- [x] Updated `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, `DECISIONS.md` (ADR-015), and `CHANGELOG.md`

## Verification & Test Results

### Passed
- `manage.py migrate` — applied `exchanges.0001_initial` cleanly on PostgreSQL
- `manage.py check` — `System check identified no issues (0 silenced).`
- `manage.py spectacular --validate --fail-on-warn` — exited 0 (added `ENUM_NAME_OVERRIDES` for `ListingTypeEnum`)
- Full backend `pytest` suite — **35 passed in 70.52s** (including multi-threaded PostgreSQL concurrency test)
- `cd mobile && npm run typecheck` (`tsc --noEmit`) — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform web` — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform android` — bundled 1,411 modules to Hermes bytecode (`4.3MB`), exited 0

### Unverified (Manual Interactive Testing)
- Two-account browser/Android walkthrough: send swap & giveaway requests → accept/reject → cancel/release → dual completion confirmation → dispute modal.

## Next Development Tasks (Phase 6 — After Approval)

- `chats` app: `Conversation` (OneToOne `ExchangeRequest`) and `Message` models, participant-only permissions, read status & unread counts, REST polling endpoints
- `notifications` app: DB-backed in-app `Notification` model wired into exchange transitions and new messages, mark-read endpoint
- Mobile: **Chats** bottom tab, conversation list, chat thread screen (polling), and in-app Notifications screen
