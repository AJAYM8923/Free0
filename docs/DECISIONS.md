# Free0 — Architectural Decision Records

## ADR-001: Modular Monolithic Architecture in a Monorepo
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Use a single Git repository with `backend/` (modular Django monolith) and `mobile/` (Expo React Native app).
- **Reason:** Zero-budget MVP developed by a small team benefits from simple deployment, atomic database transactions, low operational overhead, and clear app boundaries so modules can be extracted later if needed.
- **Alternatives Considered:** Microservices (rejected — unnecessary complexity and hosting cost), separate repos (rejected — slows MVP iteration and API contract sync).

## ADR-002: Django 5.2 LTS Over Django 4.2 LTS / 6.x
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Pin Django to the 5.2 LTS release series (`>=5.2,<5.3`).
- **Reason:** Django 4.2 LTS reached EOL in April 2026. Django 5.2 LTS receives security and bug fixes through April 2028 and has mature ecosystem compatibility with DRF, Simple JWT, `django-filter`, and `drf-spectacular`.
- **Alternatives Considered:** Django 4.2 LTS (rejected — past EOL), non-LTS releases (rejected — shorter support window).

## ADR-003: UUID Primary Key and Email Login on Custom User Model
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Define `users.User` with `id = UUIDField(primary_key=True, default=uuid.uuid4, editable=False)` and `USERNAME_FIELD = "email"` before running the first migration.
- **Reason:** Avoids enumerating sequential user IDs in public APIs, matches the project requirement for UUID public identifiers, and eliminates painful mid-project `AUTH_USER_MODEL` migrations.
- **Alternatives Considered:** Integer PK + separate `public_id` UUID (viable for very large scale, but extra join/lookup complexity unnecessary for Free0's MVP).

## ADR-004: Enable `token_blacklist` in Phase 1
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Include `rest_framework_simplejwt.token_blacklist` in `INSTALLED_APPS` alongside Simple JWT configuration from Phase 1.
- **Reason:** Enables secure logout and refresh token rotation with blacklisting in Phase 2 while keeping initial database migrations clean.

## ADR-005: PostgreSQL-Only Database Policy
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Configure PostgreSQL exclusively via `DATABASE_URL` / `DB_*` environment variables using `psycopg[binary]` and do not fall back to SQLite.
- **Reason:** Preserves parity with production (Neon PostgreSQL) and ensures constraints, partial unique indexes, and `select_for_update()` locking behave accurately.
- **Alternatives Considered:** SQLite fallback (rejected — hides locking/constraint bugs and violates project requirements).

## ADR-006: Defer NativeWind, TanStack Query, and Zustand Until Phase 2
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** In Phase 1, keep mobile dependencies strictly minimal (Expo, Expo Router, TypeScript, Axios, safe-area context, expo-constants, expo-status-bar) and style the welcome screen using centralized `constants/theme.ts` tokens with `StyleSheet`.
- **Reason:** Follows the Phase 1 instruction to install only required dependencies, keeps the foundation clean and fast to verify on Node 24, and lets us adopt NativeWind/TanStack Query/Zustand/RHF/Zod cleanly in Phase 2 when actual forms, server caching, and multi-screen UI are built.

## ADR-007: `GET /api/v1/health/` Reports Real Database Connectivity
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Execute a lightweight `SELECT 1` database check inside the health endpoint, returning HTTP `200` when healthy and HTTP `503` when PostgreSQL is unreachable.
- **Reason:** Useful for both local setup verification and Render uptime/readiness checks without exposing sensitive error details or credentials.

## ADR-008: Deactivate & Anonymize on Account Deletion
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** `DELETE /api/v1/users/me/` requires password confirmation, blacklists all outstanding refresh tokens, sets `is_active = False`, replaces email with `deleted-<uuid>@deleted.local`, sets an unusable password, and wipes Profile PII instead of hard-deleting the `User` row.
- **Reason:** Protects user privacy immediately while preserving referential integrity for future exchanges, messages, and reviews (Phases 5–7).

## ADR-009: Single-Flight JWT Refresh & SecureStore Token Persistence
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Mobile stores JWT tokens in `expo-secure-store` (native Android Keystore / iOS Keychain) and uses an Axios 401 response interceptor with a single shared `refreshInFlight` promise so concurrent expired requests do not race and blacklist each other under Simple JWT token rotation. Web preview keeps tokens in memory only (never `AsyncStorage`/`localStorage`).

## ADR-010: Continue with Token-Based `StyleSheet` Over NativeWind in Phase 2
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Keep Free0's centralized `constants/theme.ts` tokens and reusable UI primitives (`AppButton`, `AppInput`, `ErrorBanner`, `ScreenHeader`) instead of introducing NativeWind on Expo SDK 58 / React Native 0.88.
- **Reason:** Avoids extra Metro/Tailwind peer-dependency churn while keeping the bundle clean, strict TypeScript-typed, and fast. Can be revisited later if requested.

## ADR-011: Pin `react-dom@19.3.0` for Expo SDK 58 Web Testing
- **Date:** 2026-12-22
- **Status:** Accepted (Supersedes temporary `--legacy-peer-deps` note)
- **Decision:** Installed `react-dom@19.3.0` and `react-native-web@0.22.0` to match the template's pinned `react@19.3.0`, enabling browser-based dev testing (`npm run web`) without `--legacy-peer-deps`.
- **Note:** Android remains the primary target; web tokens stay in memory only (`services/tokenStorage.ts`), so a full browser refresh signs out.

## ADR-012: Listing Image Adapter & Soft Removal
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Isolate local photo validation/persistence inside `apps/listings/media.py` using Django's `default_storage` (JPEG/PNG/WEBP, 5 MB max, max 6 per listing, Pillow `verify()` check), and store only URL + `storage_id` in PostgreSQL. Soft-remove listings (`status = REMOVED`) via `DELETE` and use `on_delete=PROTECT` on `Listing.owner` / `Listing.category`.
- **Reason:** Makes swapping local storage to Cloudinary in Phase 9 a single-module change and preserves referential integrity for future exchanges and reviews.

## ADR-013: Phase 3 Bottom Tabs Without Dead Placeholder Screens
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Ship 4 active tabs in Phase 3 (**Home**, **List Item**, **My Items**, **Profile**) and add **Explore** (Phase 4) and **Chats** (Phase 6) incrementally as those features are built.
- **Reason:** Avoids presenting empty placeholder tabs before their real APIs exist.

## ADR-014: Pure PostgreSQL Haversine + Coarse Location Rounding
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Implement nearby discovery using a bounding-box pre-filter and clamped Haversine ORM expression (`apps/listings/geo.py`) rather than PostGIS in MVP. On mobile, round captured coordinates to 2 decimal places (~1.1 km grid) before uploading (`services/location.ts`), and round returned `distance_km` to 1 decimal place.
- **Reason:** Keeps MVP infrastructure zero-cost and PostGIS-free while preventing triangulation of exact residential addresses. Upgrade to PostGIS only when spatial query scale justifies it.

## ADR-015: Deterministic `Listing → ExchangeRequest` Lock Ordering
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Inside every atomic exchange transition that touches listings (`create`, `accept`, `cancel`, `complete`), acquire `select_for_update(of=("self",))` locks on involved `Listing` rows **first in ascending UUID order**, and only **then** lock the `ExchangeRequest` row.
- **Reason:** Our multi-threaded PostgreSQL test (`test_concurrent_accept_allows_only_one_reservation`) proved that locking `ExchangeRequest` before `Listing` deadlocks when two competing accepts try to reserve the same listing and auto-reject each other. Reversing to `Listing → ExchangeRequest` mathematically eliminates that deadlock.

## ADR-016: Exchange-Scoped REST Polling for Messaging & Notifications
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Auto-create a `Conversation` when an `ExchangeRequest` transitions to `ACCEPTED`, and poll via REST (`Chats` every 15s, active thread every 5s, unread bell every 30s) with DB-backed in-app notifications.
- **Reason:** Keeps MVP infrastructure zero-cost without Redis/Channels/ASGI while delivering clean read receipts, unread badges, and zero-N+1 queries. WebSockets and push notifications (FCM) can be layered later.
