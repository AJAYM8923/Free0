# Free0 — Automated & Manual Test Results

**Date:** 2026-12-22  
**Release Target:** `v0.1.0-beta.1`  
**Rule:** Results strictly distinguish **Locally Tested**, **Mocked**, **Externally Verified**, and **Untested**.

## 1. Backend Automated Checks (`backend/`)

| Check | Scope | Result | Verification Type |
|---|---|---|---|
| `manage.py check` | Django system checks | **PASS** (0 issues) | Locally Tested |
| `manage.py makemigrations --check --dry-run` | Migration drift | **PASS** (`No changes detected`) | Locally Tested |
| `manage.py check --deploy --fail-level WARNING` | Production settings (`production.py`, HSTS, SSL, cookies, WhiteNoise, Cloudinary config) | **PASS** (0 issues, 0 silenced) | Locally Tested |
| `manage.py collectstatic --no-input --dry-run` | WhiteNoise static files manifest | **PASS** (154 files) | Locally Tested |
| `manage.py spectacular --validate --fail-on-warn` | OpenAPI 3 schema (includes `/users/me/avatar/`) | **PASS** (0 warnings) | Locally Tested |
| `pytest -v` (full suite on PostgreSQL 16.16) | All 51 tests (40 existing + 11 deployment prep) | **51 passed, 36 harmless `staticfiles/` UserWarnings in 56.65s** | Locally Tested + Mocked (Cloudinary & HTTP email mocked) |
| `pytest tests/test_listings.py tests/test_deployment_prep.py` (after Pillow 13.0.0) | Image validation, Cloudinary rollback, avatar upload/replace/delete | **16 passed in 8.99s** | Locally Tested + Mocked |
| `uvx pip-audit -r requirements.txt` (before Pillow upgrade) | Backend Python dependencies | 43 CVEs in `pillow==12.3.0` | Locally Tested |
| `uvx pip-audit -r requirements.txt` (after `Pillow==13.0.0`) | Backend Python dependencies | **1 remaining (`CVE-2026-137940`, unfixed upstream, unreachable TIFF `ImageMath`)** | Locally Tested |

### Breakdown of New Regression Tests (`backend/tests/test_deployment_prep.py`)

- `test_cloudinary_listing_upload_success_and_failure` — Mocked Cloudinary (verified rollback leaves 0 orphan rows on failure)
- `test_avatar_upload_replace_delete_and_failure_safety` — Mocked Cloudinary (verified auth, validation, rollback, post-commit cleanup, `PATCH /users/me/` injection protection)
- `test_cloudinary_missing_secure_url_raises_media_upload_error` — Mocked Cloudinary
- `test_brevo_https_email_backend_sends_payload` — Mocked `urlopen`
- `test_resend_https_email_backend_sends_payload` — Mocked `urlopen`
- `test_brevo_missing_api_key_raises_when_not_silent` — Locally Tested
- `test_sentry_before_send_scrubs_sensitive_fields` — Locally Tested
- `test_sentry_init_noop_without_dsn` — Locally Tested
- `test_seed_categories_command_is_idempotent` — Locally Tested (PostgreSQL)
- `test_production_settings_requires_cloudinary_when_enabled` — Locally Tested (subprocess)
- `test_health_endpoint_exempt_from_ssl_redirect` — Locally Tested

## 2. Mobile Automated Checks (`mobile/`)

| Check | Result | Verification Type |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) | Locally Tested |
| `EXPO_NO_TELEMETRY=1 npx expo-doctor` | **19/20 PASS** (1 minor mismatch: `react-native-web@0.22.0` vs `^0.21.4`, `AUD-012`) | Locally Tested |
| `validateApiBaseUrl` unit assertions (11 cases) | **11/11 PASS** (missing/HTTP/localhost/LAN IP/malformed/valid HTTPS) | Locally Tested |
| `expo export --platform android` (release mode) | **PASS** (`11 MB` bundle; `welcome-art.png` `470 KB`; 4 DM Sans `.ttf` files `56 KB` each) | Locally Tested |
| `expo export --platform web` (release mode) | **PASS** (`8.9 MB` bundle) | Locally Tested |
| `npm audit --json` | **17 advisories** (all build-time tooling; see `docs/PRODUCTION_READINESS.md`) | Locally Tested |

## 3. External / Live Verification Status

| External Service / Target | Status |
|---|---|
| Neon PostgreSQL live connection & SSL | **Untested** (pending account setup) |
| Cloudinary live upload & persistence across restarts | **Untested** (mocked locally only) |
| Brevo live password-reset email delivery & spam check | **Untested** (mocked locally only) |
| Render deployment, Gunicorn boot, cold-start behavior | **Untested** (pending push & Blueprint deploy) |
| Sentry live backend & mobile event ingestion + scrubbing | **Untested** (unit-tested scrubber only) |
| Expo EAS standalone Android APK build & physical device QA | **Untested** (pending approval) |
