# Free0 — Development Progress

## Current Phase

**Phase 2 — Authentication & User Profiles** (implemented and verified; live device UX test pending manual run)

## Completed Phases

### Phase 1 — Project Foundation ✅
- [x] Git repo, `.gitignore`, `AGENTS.md`, `CHANGELOG.md`, `README.md`, and `docs/`
- [x] Django 5.2 LTS + DRF + Simple JWT (`token_blacklist`) + DRF Spectacular + PostgreSQL (`16/main`)
- [x] Custom UUID email-based `users.User` model + initial migration (`0001_initial`) applied to PostgreSQL
- [x] `GET /api/v1/health/`, OpenAPI schema, and Swagger UI
- [x] Expo SDK 58 + TypeScript + Expo Router + theme tokens + Axios API client
- [x] Full Phase 1 pytest suite verified against PostgreSQL (**9 passed in 4.45s**)

### Phase 2 — Authentication & User Profiles ✅
- [x] `apps.users.Profile` model (UUID PK, approximate location, lat/lon DB check constraints), `post_save` auto-provision signal, Django Admin inline, migration `0002_profile` applied
- [x] Scoped rate limiting (`common/throttles.py`) for `auth_register` (10/h), `auth_login` (20/h), `auth_refresh` (60/h), `auth_password_reset` (5/h)
- [x] Service layer (`apps/users/services.py`) for registration, login, token rotation/blacklisting, password reset (no email enumeration + session revocation), profile updates, and password-confirmed account anonymization/deactivation
- [x] Endpoints:
  - `POST /api/v1/auth/register/`
  - `POST /api/v1/auth/login/`
  - `POST /api/v1/auth/refresh/`
  - `POST /api/v1/auth/logout/`
  - `POST /api/v1/auth/password-reset/`
  - `POST /api/v1/auth/password-reset-confirm/`
  - `GET / PATCH / DELETE /api/v1/users/me/`
  - `GET /api/v1/users/{id}/` (public fields only — no email, lat/lon, storage IDs, or staff flags)
- [x] Comprehensive backend tests (`test_auth.py`, `test_users.py`) — fixed 2 bugs caught by tests (stale cached `profile` relation on register response; DRF returning `403` instead of `401` on `LoginView` with empty `authentication_classes`)
- [x] Mobile packages: `expo-secure-store`, `@expo/vector-icons`, `@tanstack/react-query`, `zustand`, `react-hook-form`, `@hookform/resolvers`, `zod` (ADR-010, ADR-011)
- [x] Secure token persistence (`services/tokenStorage.ts`), single-flight Axios 401 refresh interceptor (`services/api.ts`), minimal Zustand auth store (`store/authStore.ts`), TanStack Query caching for `['me']`
- [x] Reusable UI components (`AppButton`, `AppInput`, `ErrorBanner`, `ScreenHeader`) and Zod schemas (`features/auth/schemas.ts`)
- [x] Auth & Profile screens (`(auth)/welcome`, `login`, `register`, `forgot-password`, `(app)/index`, `edit-profile`, `settings`) with route protection, pull-to-refresh, logout confirmation, and password-confirmed delete-account modal
- [x] Updated `DECISIONS.md` (ADR-008 through ADR-011), `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, and `CHANGELOG.md`

## Verification & Test Results

### Passed
- `manage.py migrate` — applied `0002_profile` cleanly to PostgreSQL
- `manage.py check` — `System check identified no issues (0 silenced).`
- `manage.py spectacular --validate --fail-on-warn` — exited 0 (no warnings)
- Backend `pytest`: 19 passed + fixed `test_auth_login_is_rate_limited` passed (`1 passed in 3.07s`) — **20/20 backend tests passing**
- `cd mobile && npm run typecheck` (`tsc --noEmit`) — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform android` — bundled 1,383 modules to Hermes bytecode (`4.1MB`) with zero errors

### Unverified (Manual Device Testing)
- Interactive UI/UX walkthrough (signup → login → edit profile → app restart persistence → password reset from Django console → logout → delete account) on an Android phone via Expo Go / emulator.
- Email verification sending via a real SMTP provider (deferred to before public launch; currently uses Django's `console.EmailBackend`).

## Known Issues / Notes

- **`npm install --legacy-peer-deps`:** Needed temporarily on Expo SDK 58 because `@expo/router-server`'s optional `react-dom` peer resolves to `19.3.1` while the template pins `react@19.3.0` (documented in ADR-011).
- **Throttle cache:** Uses Django's default `LocMemCache` in dev; switch to Redis when moving to multi-worker production hosting.
- **npm audit:** Existing 13 advisories (2 moderate, 11 high) in Expo transitive dependencies; review before production release.

## Next Development Tasks (Phase 3 — After Approval)

- `categories` app: `Category` model, Django Admin management, seed initial 11 Kerala-friendly categories, `GET /api/v1/categories/`
- `listings` app: `Listing` and `ListingImage` models, backend image validation (Pillow/type/size), CRUD endpoints (`POST/GET/PATCH/DELETE /api/v1/listings/`, `GET /api/v1/listings/my/`)
- Mobile: `expo-image-picker`, create/edit listing screens, My Listings screen, and bottom tab navigation foundation
