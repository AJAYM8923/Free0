# Free0 — Production Readiness & Audit Status

**Release Target:** `v0.1.0-beta.1` (Android APK, `version: 0.1.0`, `android.versionCode: 1`, `package: com.free0.app`)  
**Updated:** 2026-12-22  
**Budget Constraint:** ₹0 (verified free tiers only)

## 1. Readiness Verdict

**Status:** **READY FOR HOSTED BETA DEPLOYMENT (Pending External Account Setup & Approval)**

All **5 P1 deployment blockers** (`AUD-001`–`AUD-005`), **profile picture upload** (`AUD-006`), **asset optimization** (`AUD-008`), **theme color alignment** (`AUD-010`), and **offline / cold-start feedback** (`AUD-011`) are implemented and verified locally (with external cloud services mocked). No P0 issues exist. Live end-to-end verification against Neon, Cloudinary, Brevo, Render, Sentry, and a physical Android APK build awaits user approval to create external accounts and push to GitHub.

## 2. Audit Issue Status (`AUD-001` – `AUD-012`)

| ID | Severity | Module | Issue | Status | Notes / Files Affected |
|---|---|---|---|---|---|
| `AUD-001` | P1 | Backend Media | Local filesystem media wiped on Render restarts | **Fixed (Local + Mocked)** | `backend/apps/listings/media.py`, `config/settings/base.py`, `config/settings/production.py`. Cloudinary adapter with `quality="auto"`, `fetch_format="auto"`, `1280×1280` limit, atomic rollback cleanup on upload failure. Live Cloudinary upload pending account setup. |
| `AUD-002` | P1 | Backend Hosting | Missing Gunicorn, WhiteNoise, and Render config | **Fixed (Local Verified)** | `backend/requirements.txt`, `backend/build.sh`, `render.yaml`, `config/settings/production.py`. `gunicorn --workers 1 --threads 4 --timeout 120`, `CompressedManifestStaticFilesStorage`, `SECURE_REDIRECT_EXEMPT = [r"^api/v1/health/$"]`, idempotent `seed_categories`. |
| `AUD-003` | P1 | Backend Email | No production password-reset email delivery; Render Free blocks SMTP | **Fixed (Local + Mocked)** | `backend/common/email_backends.py` (`BrevoHTTPSBackend`, `ResendHTTPSBackend` over port 443), `PASSWORD_RESET_TIMEOUT = 3600`. Verified Render Free blocks ports 25, 465, 587. **Caveat:** Without a custom domain (SPF/DKIM/DMARC), Brevo emails from unauthenticated senders may land in spam on Gmail/Yahoo. |
| `AUD-004` | P1 | Mobile API Client | Silent `localhost` fallback in release builds; 10s timeout breaks Render cold starts | **Fixed (Local Verified)** | `mobile/services/api.ts`, `mobile/services/errors.ts`, `mobile/app/_layout.tsx`. Strict HTTPS + non-private-host validation in `!__DEV__` (11/11 unit assertions passed); 60s timeout; transient network errors on refresh/hydration preserve tokens instead of logging users out. |
| `AUD-005` | P1 | Mobile Build | Missing `eas.json` and `android.versionCode` | **Fixed (Local Verified)** | `mobile/eas.json` (`preview` APK + `production` AAB), `mobile/app.json` (`version: "0.1.0"`, `extra.releaseLabel: "0.1.0-beta.1"`, `android.package: "com.free0.app"`, `android.versionCode: 1`). Cloud EAS build NOT triggered yet. |
| `AUD-006` | P2 | Profile Avatar | Missing multipart profile picture upload endpoint and UI | **Fixed (Local + Mocked)** | `POST/DELETE /api/v1/users/me/avatar/` in `backend/apps/users/{views,services,user_urls}.py`; removed `avatar_url`/`avatar_storage_id` from `UpdateMeSerializer` (prevents arbitrary URL/storage ID injection); `mobile/services/auth.ts`, `mobile/app/(app)/edit-profile.tsx` (`expo-image-picker`, 5 MB client guard). |
| `AUD-007` | P2 | Backend Security | Image validation library vulnerabilities (`pillow==12.3.0` had 43 advisories) | **Mitigated (42/43 Fixed)** | Upgraded `Pillow` to `13.0.0` (`backend/requirements.txt`). Only `CVE-2026-137940` remains (unfixed upstream; `ImageMath` TIFF `INT32_MIN / -1` crash — **not reachable** in Free0 because Free0 never calls `ImageMath` and rejects TIFF uploads). |
| `AUD-008` | P3 | Mobile Assets | Oversized `welcome-art.png` (2.18 MB) & barrel DM Sans font import | **Fixed (Local Verified)** | Compressed `mobile/assets/welcome-art.png` to `470 KB` (960×960 quantized 256-color PNG, **78.4% smaller**, visually verified crisp). Updated `mobile/app/_layout.tsx` to import only 4 used DM Sans weight subpaths (`400`, `500`, `600`, `700`). |
| `AUD-009` | P2 | Mobile Dependencies | `npm audit` reported 13 (now 17 after `@sentry/react-native` & `expo-splash-screen`) advisories | **Documented (Build-time Only)** | All 17 advisories traced to 4 root build-time CLI/config/bundler packages (`plist`, `minimatch`, `glob` — see Section 3 below). None ship in the Android JS runtime. Do **not** run `npm audit fix --force` (npm suggests downgrading `expo` to `52.0.49`, breaking SDK 58). |
| `AUD-010` | P3 | Mobile Branding | Outdated `app.json` theme colors (`#F4F7F5` / `#16A34A`) and missing SDK 58 splash plugin | **Fixed (Local Verified)** | Updated `mobile/app.json` to `#FCFBF7` background, `#006548` adaptive icon background, and added `expo-splash-screen` plugin (`#FCFBF7`). `expo-doctor` config schema check now passes. |
| `AUD-011` | P3 | Mobile UX | No offline or slow-server cold-start feedback | **Fixed (Local Verified)** | Added `mobile/store/networkStore.ts` and `mobile/components/ui/NetworkStatusBanner.tsx` (shows amber waking banner after 4s and red offline banner with Retry button). |
| `AUD-012` | P3 | Mobile Dev Tooling | `react-native-web@0.22.0` vs Expo SDK 58 expected `^0.21.4` | **Open (Low / Web-only)** | `expo-doctor` passes **19/20** checks. Only `react-native-web` differs by minor version; web export succeeds cleanly and Android APK builds do not use `react-native-web`. |

## 3. Dependency Security Review

### 3.1 Python (`uvx pip-audit -r backend/requirements.txt`)

- **Before upgrade (`Pillow==12.3.0`):** 43 known vulnerabilities in `pillow`; 0 in all other packages.
- **After upgrade (`Pillow==13.0.0`):** **1 remaining vulnerability**:
  - `CVE-2026-137940` (`GHSA-rr9w-vmjp-9cg9`) — `pillow 13.0.0` — **No fix version available yet.** Integer overflow / SIGFPE in `ImageMath` divide/modulo with `INT32_MIN / -1` on a crafted mode-`I` TIFF.
  - **Reachability:** **Not reachable** — Free0 never invokes `ImageMath` and strictly rejects any non-JPEG/PNG/WEBP upload via extension check and `Image.format` verification.
  - **Remaining risk:** Very low. Monitor Pillow releases for a future patch.

### 3.2 Node / Expo (`npm audit --json` — 17 advisories)

All 17 advisories stem from **build-time tooling** (CLI, config plugins, Xcode project parsing, bundler plugins), not the runtime JS bundle executed on Android devices. `npm audit fix --force` is **prohibited** because it recommends breaking major downgrades (`expo@52.0.49` or `@sentry/react-native@8.20.0`).

| # | Package | Installed Version | Severity | Direct? | Root Cause / Advisory | Build vs Runtime | Reachable on Device? | Patch / Mitigation & Remaining Risk |
|---|---|---|---|---|---|---|---|---|
| 1 | `plist` | `3.1.1` | High | No | `GHSA-rwwr-mcmf-whxp` (uncontrolled recursion in binary plist parser, `<5.0.1`) | Build-time (iOS/Xcode plist parsing) | No | Wait for upstream Expo SDK patch (`expo-config-plugins` -> `xcode`). Low risk on trusted CI/dev machines. |
| 2 | `simple-plist` | `1.3.1` | High | No | Transitively via `plist` | Build-time | No | Same as `plist`. |
| 3 | `xcode` | `4.0.0` | High | No | Transitively via `simple-plist` | Build-time | No | Same as `plist`. |
| 4 | `@expo/config-plugins` | `58.0.14` | High | No | Transitively via `xcode` | Build-time | No | Track Expo SDK 58 patch releases. |
| 5 | `@expo/config` | `58.0.13` | High | No | Transitively via `@expo/config-plugins` | Build-time | No | Track Expo SDK 58 patch releases. |
| 6 | `@expo/inline-modules` | `0.2.11` | High | No | Transitively via `@expo/config-plugins` | Build-time | No | Track Expo SDK 58 patch releases. |
| 7 | `@expo/local-build-cache-provider` | `58.0.13` | High | No | Transitively via `@expo/config` | Build-time | No | Track Expo SDK 58 patch releases. |
| 8 | `@expo/metro-config` | `58.0.28` | High | No | Transitively via `@expo/config` | Build-time | No | Track Expo SDK 58 patch releases. |
| 9 | `@expo/prebuild-config` | `58.0.21` | High | No | Transitively via `@expo/config`, `@expo/config-plugins` | Build-time | No | Track Expo SDK 58 patch releases. |
| 10 | `@expo/cli` | `58.1.26` | High | No | Transitively via `@expo/config`, plugins, metro-config | Build-time | No | Track Expo SDK 58 patch releases. |
| 11 | `expo` | `58.1.4` | High | Yes | Transitively via `@expo/*` above | Build-time graph | No | Do not downgrade to Expo 52. Upgrade within SDK 58 when patched. |
| 12 | `expo-splash-screen` | SDK 58 | High | Yes | Transitively via `@expo/config-plugins` | Build-time graph | No | Upgrade within SDK 58 when patched. |
| 13 | `minimatch` | `10.2.6` | Moderate | No | `GHSA-g3hv-75wg-m249` (ReDoS/globparts) & `GHSA-c859-jr93-m5j4` (`escape()` mismatch) | Build-time | No | Only processes developer-controlled project globs. Low risk. |
| 14 | `@expo/fingerprint` | `0.22.0` | Moderate | No | Transitively via `minimatch` | Build-time | No | Same as `minimatch`. |
| 15 | `glob` | `13.0.7` | Moderate | No | `GHSA-qxr8-q827-836c` & transitively via `minimatch` | Build-time | No | Same as `minimatch`; do not run untrusted globs. |
| 16 | `@sentry/bundler-plugins` | `10.75.2` | Moderate | No | Transitively via `glob` | Build-time (source maps upload) | No | Track `@sentry/react-native` minor/patch updates. |
| 17 | `@sentry/react-native` | `8.28.1` | Moderate | Yes | Transitively via `@sentry/bundler-plugins` | Build-time graph (runtime SDK unaffected) | No | Do not downgrade to `8.20.0`. Update when upstream bumps bundler-plugins. |

## 4. Infrastructure Cost Estimate (Initial Beta)

| Service | Tier | Verified Key Free-Tier Limits | Monthly Cost |
|---|---|---|---|
| **Render** (Web Service) | Free | 750 workspace hrs/mo, ~0.1 CPU / 512 MB RAM, sleeps after 15 min idle (~30–60s cold start), ephemeral disk, blocks SMTP 25/465/587 | **₹0** |
| **Neon** (PostgreSQL) | Free | 1 GB storage/project, 100 CU-hours/mo, scales to zero after 5 min idle, 5 GB egress/mo, SSL required | **₹0** |
| **Cloudinary** (Media) | Free | 25 unified credits/mo (storage + bandwidth + transforms), no auto-charges | **₹0** |
| **Brevo** (Email API) | Free | 300 emails/day over HTTPS port 443; no domain purchase strictly required (deliverability caveat applies) | **₹0** |
| **Sentry** (Monitoring) | Free Developer | 5,000 errors/mo, 1 user, 30-day retention, drops excess with no overages | **₹0** |
| **Expo EAS** (Build) | Free | 15 Android builds/mo, low-priority queue, 45 min max build time | **₹0** |
| **Total** | | | **₹0 / month** |
