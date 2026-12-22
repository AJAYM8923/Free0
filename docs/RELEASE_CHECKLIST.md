# Free0 — Beta Release Checklist (`v0.1.0-beta.1`)

## A. Local Pre-Deployment (Done)

- [x] `backend/manage.py check` passes (0 issues)
- [x] `backend/manage.py check --deploy --fail-level WARNING` passes (0 issues)
- [x] `backend/manage.py makemigrations --check --dry-run` (`No changes detected`)
- [x] `backend/manage.py collectstatic --no-input --dry-run` passes
- [x] OpenAPI schema (`spectacular --validate --fail-on-warn`) passes
- [x] Full backend PostgreSQL `pytest` suite passes (51/51)
- [x] `Pillow` upgraded to `13.0.0` (42/43 CVEs eliminated; 1 unreachable upstream CVE documented)
- [x] Mobile `tsc --noEmit` passes (0 errors)
- [x] `expo-doctor` passes (19/20; only `react-native-web` minor mismatch noted)
- [x] `validateApiBaseUrl` unit assertions pass (11/11)
- [x] `welcome-art.png` compressed (2.18 MB → 470 KB) & 4 DM Sans weights imported individually
- [x] `mobile/eas.json` (`preview` APK + `production` AAB) & `mobile/app.json` (`com.free0.app`, `versionCode: 1`, `#FCFBF7` / `#006548`) configured
- [x] Sentry backend & mobile integrated with strict PII scrubbing
- [x] No `.env` files committed; no secrets in `EXPO_PUBLIC_*`

## B. Pre-Deploy Approvals & External Setup (Pending User)

- [ ] User creates Neon PostgreSQL free project (`free0-beta`)
- [ ] User creates Cloudinary free account & copies credentials
- [ ] User creates Brevo free account & verifies sender email
- [ ] User creates Sentry free account (`free0-backend` & `free0-mobile` projects)
- [ ] User approves `git push origin main`
- [ ] User creates Render Blueprint service & enters secrets from `docs/ENVIRONMENT_CONFIGURATION.md`

## C. Post-Deploy Hosted Verification

- [ ] `GET https://<HOST>/api/v1/health/` returns HTTP `200` (`status: ok`, `database: ok`)
- [ ] `GET https://<HOST>/api/v1/categories/` returns `11` categories
- [ ] Swagger UI (`/api/docs/`) and Django Admin (`/admin/`) load with HTTPS and static assets (WhiteNoise)
- [ ] Superuser created
- [ ] Listing image upload returns `https://res.cloudinary.com/...` and persists across Render restart
- [ ] Avatar upload/replace/delete returns `https://res.cloudinary.com/...`
- [ ] Password reset email delivers (note Spam folder caveat without custom domain)
- [ ] Sentry test exception appears with PII scrubbed (`email`/`password`/`Authorization` = `[Filtered]`)

## D. APK Build & Beta Acceptance Criteria

- [ ] `eas init` completed and `EXPO_PUBLIC_API_URL` + `EXPO_PUBLIC_SENTRY_DSN` configured in EAS `preview` env
- [ ] User approves `eas build --platform android --profile preview`
- [ ] APK installs cleanly on a physical Android device
- [ ] Works independently of Expo Go, Metro, and local laptop
- [ ] Core two-account manual test plan executed (`docs/TEST_PLAN.md`)
- [ ] Zero unresolved P0 or P1 issues in `docs/BUG_TRACKER.md`
- [ ] `docs/TEST_RESULTS.md` and `CHANGELOG.md` updated before sharing with friends/testers
