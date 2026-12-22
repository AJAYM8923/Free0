# Free0 — Development Progress

## Current Phase

**Phase 4 — Item Discovery** (implemented and verified; interactive UI test pending manual run)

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
- Mobile `expo-image-picker`, cross-platform `FormData` upload, bottom tabs foundation, listing detail & edit screens

### Phase 4 — Item Discovery ✅
- [x] Bounded pagination (`common/pagination.py`, `page_size=20`, `max_page_size=50`)
- [x] `ListingFilter` (`category`, `category_slug`, `listing_type`, `condition`, `city`) + DRF `SearchFilter` (`title`, `description`, `city`, `locality`) + `OrderingFilter` (`created_at`, `title`)
- [x] PostgreSQL bounding-box + clamped Haversine ORM expression (`apps/listings/geo.py`, pure Django ORM without PostGIS — ADR-014) with `Cast(..., FloatField())` for Decimal coordinates
- [x] `GET /api/v1/listings/nearby/` (`lat`, `lon`, `radius_km` `0.5..500`, default `25`) returning rounded `distance_km` sorted nearest-first while keeping exact coordinates/emails hidden
- [x] Backend tests (`backend/tests/test_discovery.py`) covering search, filters, sorting, pagination, nearby ordering, combined filters, privacy, and invalid parameters
- [x] Mobile `expo-location` (config plugin in `app.json`) + `services/location.ts` rounding device coordinates to 2 decimal places (~1.1 km grid)
- [x] **Explore** bottom tab (`(tabs)/explore.tsx`): debounced search, **Nearby** toggle, quick type pills, Filters modal sheet (category, condition, city, radius, sort), infinite pagination (`useInfiniteQuery`)
- [x] Upgraded **Home** tab (`(tabs)/index.tsx`): city/locality pill, search bar shortcut, horizontal category rail, Swap/Giveaway chips, infinite scroll
- [x] Optional "Attach approximate area" toggle on **List Item** (`(tabs)/create.tsx`) and rounded distance badge on `ListingCard`
- [x] Updated `API_SPECIFICATION.md`, `DECISIONS.md` (ADR-014), and `CHANGELOG.md`

## Verification & Test Results

### Passed
- `manage.py check` — `System check identified no issues (0 silenced).`
- `manage.py spectacular --validate --fail-on-warn` — exited 0 (no warnings)
- Full backend `pytest` suite — **31 passed in 45.07s**
- `cd mobile && npm run typecheck` (`tsc --noEmit`) — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform web` — exited 0
- `cd mobile && EXPO_NO_TELEMETRY=1 npx expo export --platform android` — bundled 1,406 modules to Hermes bytecode (`4.3MB`), exited 0

### Unverified (Manual Interactive Testing)
- Manual browser / Android Expo Go walkthrough of search, filters, category rail shortcuts, infinite scroll, and **Nearby** geolocation permissions.

## Next Development Tasks (Phase 5 — After Approval)

- `exchanges` app: `ExchangeRequest` model with DB constraints preventing self-requests and enforcing `offered_item` iff `SWAP`, partial unique indexes preventing duplicate active requests
- Atomic service layer using `transaction.atomic()` and `select_for_update()` for reservation, rejection of conflicting pending requests, cancellation release, dual completion confirmation, and dispute status
- Endpoints: `POST/GET /api/v1/exchanges/`, `/sent/`, `/received/`, `/{id}/`, `/{id}/accept/`, `/reject/`, `/cancel/`, `/complete/`
- PostgreSQL concurrency tests verifying two simultaneous accepts cannot double-reserve an item
- Mobile: Send Swap/Giveaway Request screen, Exchanges tab/screens (Sent / Received / Detail with Accept/Reject/Cancel/Confirm Complete)
