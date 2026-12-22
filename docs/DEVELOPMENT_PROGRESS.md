# Free0 — Development Progress

## Current Phase

**Phase 3 — Categories & Item Listings** (implemented and verified; interactive UI test pending manual run)

## Completed Phases

### Phase 1 — Project Foundation ✅
- Git repo, docs, Django 5.2 LTS + DRF + Simple JWT (`token_blacklist`) + DRF Spectacular + PostgreSQL (`16/main`)
- Custom UUID email-based `users.User` model, `GET /api/v1/health/`, OpenAPI/Swagger
- Expo SDK 58 + TypeScript + Expo Router + theme tokens + Axios API client

### Phase 2 — Authentication & User Profiles ✅
- `apps.users.Profile`, auto-provision signal, Django Admin inline, rate-limited auth endpoints (`register`, `login`, `refresh`, `logout`, `password-reset`, `password-reset-confirm`), `users/me/` (`GET`/`PATCH`/`DELETE`), public `users/{id}/`
- Mobile `expo-secure-store` persistence, single-flight Axios refresh interceptor, Zustand auth store, TanStack Query, RHF + Zod, reusable UI primitives, auth & profile screens
- Verified web testing support (`react-dom@19.3.0`, `react-native-web@0.22.0`, cross-platform logout `Modal`)

### Phase 3 — Categories & Item Listings ✅
- [x] `apps.categories` app: `Category` model, Django Admin, idempotent seed migration (`0002_seed_categories`) with 11 MVP categories, `GET /api/v1/categories/`
- [x] `apps.listings` app: `Listing` and `ListingImage` models with DB check constraints & indexes (`status`/`created_at`, `category`/`status`, `listing_type`/`status`, `owner`/`status`), `on_delete=PROTECT` on `owner`/`category`, Django Admin with image inline
- [x] Image validation & storage adapter (`apps/listings/media.py`): JPEG/PNG/WEBP only, 5 MB max per image, max 6 images per listing, Pillow `verify()` integrity check, cleanup on failure, local `MEDIA_ROOT` storage ready to swap to Cloudinary in Phase 9
- [x] Object-level ownership permission (`IsListingOwnerOrReadOnly`), service layer (`apps/listings/services.py`), soft removal (`status=REMOVED`), and guards preventing direct edits to `RESERVED`/`COMPLETED`/`REMOVED` statuses
- [x] Endpoints:
  - `GET /api/v1/categories/`
  - `GET / POST /api/v1/listings/` (multipart image upload or JSON)
  - `GET /api/v1/listings/my/` (optional `?status=`)
  - `GET / PATCH / DELETE /api/v1/listings/{id}/`
  - `POST /api/v1/listings/{id}/images/`
  - `DELETE /api/v1/listings/{id}/images/{image_id}/`
- [x] Privacy: public responses never expose `latitude`, `longitude`, `owner.email`, or `images[].storage_id`
- [x] Mobile: `expo-image-picker` (with config plugin), cross-platform `FormData` upload helper (native + web `Blob`), `ListingCard`, `ListingPhotoPicker`, 4 active bottom tabs (**Home**, **List Item**, **My Items**, **Profile** — ADR-013), listing detail screen (`listing/[id]`), and edit listing screen with photo add/delete (`listing/edit/[id]`)
- [x] Updated `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, `DECISIONS.md` (ADR-012, ADR-013), and `CHANGELOG.md`

## Verification & Test Results

### Passed
- `manage.py migrate` — applied `categories.0001_initial`, `categories.0002_seed_categories`, `listings.0001_initial` cleanly on PostgreSQL
- `manage.py check` — `System check identified no issues (0 silenced).`
- `manage.py spectacular --validate --fail-on-warn` — exited 0 (fixed OpenAPI schema annotations for `MyListingsView` and `ListingImagesUploadView`)
- Full backend `pytest` suite — **27 passed in 35.98s**
- `cd mobile && npm run typecheck` (`tsc --noEmit`) — exited 0 (after tightening TS 6 `tabBarIcon` color, `FlatList` optional components, and typed route `/(app)/(tabs)`)
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform web` — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform android` — bundled 1,397 modules to Hermes bytecode (`4.2MB`), exited 0

### Unverified (Manual Interactive Testing)
- End-to-end manual walkthrough of creating a listing with multiple photos, viewing Home / My Items / Detail, pausing, editing photos, and removing a listing in browser and/or Expo Go on Android.

## Next Development Tasks (Phase 4 — After Approval)

- Discovery APIs: search (`title`/`description`), filters (`category`, `listing_type`, `condition`, approximate distance), sorting, and `GET /api/v1/listings/nearby/`
- Mobile: **Explore** bottom tab, search bar, category chips, filter sheet, infinite pagination, and richer Home feed
