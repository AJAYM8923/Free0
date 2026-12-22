# Free0 — Bug Tracker

**Bug Statuses:** `Open` · `Investigating` · `In Progress` · `Fixed` · `Retesting` · `Verified` · `Closed` · `Reopened`  
**Severities:** `P0` (Critical) · `P1` (Major/Blocker) · `P2` (Non-critical) · `P3` (Minor/Cosmetic)

## Active & Audit Items

| Bug ID | Title | Module | App Version | Severity | Root Cause | Files Affected | Status | Retest Result |
|---|---|---|---|---|---|---|---|---|
| `AUD-001` | Local media wiped on Render restarts | Backend Media | `0.1.0-beta.1` | P1 | Ephemeral disk on Render | `apps/listings/media.py`, `config/settings/{base,production}.py` | Fixed (Mocked) | Local/mocked pytest passed; live Cloudinary pending |
| `AUD-002` | Missing Gunicorn, WhiteNoise & Render config | Backend Deploy | `0.1.0-beta.1` | P1 | No prod WSGI/static config | `requirements.txt`, `build.sh`, `render.yaml`, `production.py` | Verified (Local) | `check --deploy` & `collectstatic --dry-run` passed; live Render pending |
| `AUD-003` | No prod email delivery; Render Free blocks SMTP | Backend Email | `0.1.0-beta.1` | P1 | SMTP ports 25/465/587 blocked | `common/email_backends.py`, `config/settings/base.py` | Fixed (Mocked) | Mocked Brevo/Resend passed; live delivery pending |
| `AUD-004` | Silent localhost fallback & 10s timeout on mobile | Mobile API | `0.1.0-beta.1` | P1 | No release URL check; short timeout | `mobile/services/api.ts`, `errors.ts`, `app/_layout.tsx` | Verified (Local) | 11/11 URL assertions + typecheck + Android export passed |
| `AUD-005` | Missing `eas.json` & `android.versionCode` | Mobile Build | `0.1.0-beta.1` | P1 | No EAS config created yet | `mobile/eas.json`, `mobile/app.json` | Verified (Local) | `expo-doctor` schema check passed; cloud build pending |
| `AUD-006` | Missing multipart profile picture upload | Users / Profile | `0.1.0-beta.1` | P2 | Only URL fields existed | `apps/users/{views,services,serializers,user_urls}.py`, `edit-profile.tsx` | Fixed (Mocked) | Mocked pytest + typecheck passed; live upload pending |
| `AUD-007` | 43 CVEs in `pillow==12.3.0` | Backend Deps | `0.1.0-beta.1` | P2 | Outdated Pillow release | `backend/requirements.txt` | Retesting (42/43 Fixed) | Upgraded to `13.0.0`; 1 unfixed unreachable TIFF CVE remains |
| `AUD-008` | Oversized `welcome-art.png` & barrel font import | Mobile Assets | `0.1.0-beta.1` | P3 | 2.18 MB PNG + barrel import | `mobile/assets/welcome-art.png`, `mobile/app/_layout.tsx` | Verified (Local) | Reduced to 470 KB; 4 DM Sans `.ttf` files bundled |
| `AUD-009` | 17 npm audit advisories (build-time tooling) | Mobile Deps | `0.1.0-beta.1` | P2 | Transitive `plist`/`minimatch`/`glob` | `mobile/package-lock.json` | Open (Accepted Risk) | None ship in runtime; awaiting upstream Expo/Sentry patches |
| `AUD-010` | Outdated `app.json` colors & SDK 58 splash field | Mobile Config | `0.1.0-beta.1` | P3 | Old pre-redesign tokens | `mobile/app.json` | Verified (Local) | `#FCFBF7` / `#006548` + `expo-splash-screen` plugin; `expo-doctor` passed |
| `AUD-011` | No offline or slow-server cold-start banner | Mobile UX | `0.1.0-beta.1` | P3 | No network feedback UI | `mobile/store/networkStore.ts`, `NetworkStatusBanner.tsx` | Fixed (Local) | Typecheck & export passed; physical device test pending |
| `AUD-012` | `react-native-web@0.22.0` vs expected `^0.21.4` | Mobile Tooling | `0.1.0-beta.1` | P3 | Minor version drift | `mobile/package.json` | Open | Web export works; Android APK unaffected |

## New Bug Entry Template

```text
- Bug ID: BUG-XXX
- Title:
- Affected module:
- App version: 0.1.0-beta.1
- Device / Android version / Network type:
- Severity: P0 | P1 | P2 | P3
- Reproduction steps:
- Expected behaviour:
- Actual behaviour:
- Screenshot / Sentry ID / Logs:
- Root cause:
- Proposed fix:
- Files affected:
- Status: Open
- Retest result:
- Requires backend redeploy / new APK?:
```
