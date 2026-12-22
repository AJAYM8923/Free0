# Free0 — Development Progress

## Current Phase

**Phase 9 (Preparation Complete) — Ready for Hosted Beta Deployment (`v0.1.0-beta.1`)**

Local deployment preparation is complete and verified. **No external cloud resources, Git pushes, Render deployments, or EAS builds have been triggered yet** — awaiting user approval.

## Completed Phases

### Phases 1–8 — Full MVP Implementation ✅
- **Phase 1:** Django 5.2 LTS + DRF + Simple JWT (`token_blacklist`) + DRF Spectacular + PostgreSQL 16 + custom UUID email `users.User` + Expo/TS mobile scaffold.
- **Phase 2:** Auth, profiles, rate limiting, `expo-secure-store`, single-flight refresh interceptor, RHF + Zod.
- **Phase 3:** 11 seeded categories, `Listing` + `ListingImage`, Pillow validation, CRUD + soft delete.
- **Phase 4:** Pagination, `ListingFilter`, PostgreSQL Haversine `nearby/`, **Explore** tab, filters modal.
- **Phase 5:** `ExchangeRequest`, deadlock-free `Listing → ExchangeRequest` locking, dual-confirmation, PostgreSQL concurrency tests.
- **Phase 6:** `Conversation` + `Message` (5s polling), `Notification`, 5-tab bar (**Home**, **Explore**, **List Item**, **Chats**, **Profile**).
- **Phase 7:** `WishList`, `Review`, live `average_rating`, `REVIEW_REMINDER` notifications.
- **Phase 8:** `Report`, `BlockedUser`, symmetric blocking, Django Admin moderation actions, anti-spam throttles.
- **UI Redesign:** Matched to `ui referernce/` (`#FCFBF7`, `#006548`, `#E1F3E9`, `#D4FF91`, `#FFF1C6`, DM Sans).

### Phase 9A — Local Deployment Preparation (`v0.1.0-beta.1`) ✅
- [x] **AUD-001:** Cloudinary media adapter (`backend/apps/listings/media.py`) with local dev fallback, `quality="auto"`, `fetch_format="auto"`, `1280×1280` listing limit, `512×512` face-crop avatars, rollback cleanup on failure.
- [x] **AUD-002:** `gunicorn==23.0.0`, `whitenoise==6.12.0` (`CompressedManifestStaticFilesStorage`), `backend/build.sh`, `render.yaml`, `SECURE_REDIRECT_EXEMPT` for `/api/v1/health/`, idempotent `seed_categories` command.
- [x] **AUD-003:** Verified Render Free blocks SMTP ports 25/465/587. Implemented `BrevoHTTPSBackend` & `ResendHTTPSBackend` over port 443 (`backend/common/email_backends.py`) + `PASSWORD_RESET_TIMEOUT = 3600`.
- [x] **AUD-004:** Strict release API URL validation (HTTPS + no localhost/private IPs), 60s cold-start timeout, transient-error refresh/hydration token preservation (`mobile/services/api.ts`, `mobile/app/_layout.tsx`).
- [x] **AUD-005:** `mobile/eas.json` (`preview` APK + `production` AAB), `mobile/app.json` (`version: "0.1.0"`, `extra.releaseLabel: "0.1.0-beta.1"`, `com.free0.app`, `versionCode: 1`).
- [x] **AUD-006:** `POST/DELETE /api/v1/users/me/avatar/` + removed arbitrary `avatar_url`/`avatar_storage_id` from `PATCH /users/me/` + avatar picker UI in `mobile/app/(app)/edit-profile.tsx`.
- [x] **AUD-007:** `uvx pip-audit` found 43 CVEs in `pillow==12.3.0`; upgraded to `Pillow>=13.0,<14.0` (`13.0.0`), leaving 1 unfixed unreachable TIFF `ImageMath` CVE (`CVE-2026-137940`).
- [x] **AUD-008:** Compressed `welcome-art.png` (`2.18 MB` → `470 KB`, 78.4% reduction) and switched to 4 subpath DM Sans imports.
- [x] **AUD-009:** Individually documented all 17 npm audit advisories (build-time tooling only; `npm audit fix --force` avoided).
- [x] **AUD-010:** Updated `mobile/app.json` colors (`#FCFBF7` / `#006548`) and added `expo-splash-screen` plugin.
- [x] **AUD-011:** Added `NetworkStatusBanner` + `networkStore` for slow-server waking (>4s) and offline retry feedback.
- [x] **Sentry:** Integrated `sentry-sdk[django]` (`backend/common/sentry.py`) and `@sentry/react-native` (`mobile/services/sentry.ts`) with strict PII scrubbing and zero tracing/profiling/replay.
- [x] **Documentation:** Created/updated `PRODUCTION_READINESS.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_CONFIGURATION.md`, `TEST_PLAN.md`, `TEST_RESULTS.md`, `BUG_TRACKER.md`, `RELEASE_CHECKLIST.md`, `MONITORING_GUIDE.md`, `ROLLBACK_GUIDE.md`, `CHANGELOG.md`, `README.md`, `AGENTS.md`.

## Latest Verification Results

- Backend `manage.py check`, `makemigrations --check --dry-run`, `check --deploy --fail-level WARNING`, `collectstatic --dry-run`, `spectacular --validate --fail-on-warn`: **ALL PASS**
- Backend `pytest`: **51/51 passed** (PostgreSQL 16.16; Cloudinary & email mocked)
- Mobile `tsc --noEmit`: **PASS (0 errors)**
- Mobile `expo-doctor`: **19/20 PASS** (only `react-native-web` minor mismatch, `AUD-012`)
- Mobile `validateApiBaseUrl`: **11/11 assertions PASS**
- Mobile `expo export --platform android` (`11 MB`) & `--platform web` (`8.9 MB`): **PASS**

## Next Steps (Pending User Approval)

1. User creates free accounts on Neon, Cloudinary, Brevo, Sentry, and Expo.
2. Push changes to GitHub (`origin/main`) and deploy Render Blueprint (`render.yaml`).
3. Verify hosted endpoints, Cloudinary persistence, password reset email, and Sentry scrubbing.
4. Configure EAS `preview` environment variables and run `eas build --platform android --profile preview`.
5. Execute `docs/TEST_PLAN.md` across two accounts on a physical Android device.
