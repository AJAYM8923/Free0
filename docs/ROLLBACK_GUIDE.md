# Free0 — Rollback Guide

## 1. Backend Rollback (Render)

1. Open Render → `free0-api` → **Events / Deploys**.
2. Locate the last known healthy deploy.
3. Click **Rollback to this deploy** (restores the previous container/build in ~1–2 min).
4. Verify:
   ```bash
   curl -i https://<YOUR-RENDER-HOST>/api/v1/health/
   ```
5. Revert the bad commit on Git (`git revert <commit>`) and push to `main` so future auto-deploys stay clean.

## 2. Database Migration Caution

- Render code rollbacks do **NOT** automatically revert PostgreSQL schema migrations.
- **Rule:** Prefer backward-compatible additive migrations (add nullable column → deploy → backfill → enforce).
- Before running any risky migration on Neon: create a **Neon branch** snapshot from the Neon Console so you can inspect or restore data cleanly without losing beta user records.
- Never run `migrate zero`, `DROP TABLE`, or destructive SQL against the live beta DB without explicit approval and a verified Neon backup/branch.

## 3. Mobile APK Rollback

Installed Android APKs cannot be silently downgraded over a higher `versionCode`.

1. Check out the last known good Git tag/commit.
2. **Increment** `android.versionCode` in `mobile/app.json` (e.g., `2` → `3`) so Android accepts it as a forward update over the broken APK.
3. Rebuild with `eas build --platform android --profile preview`.
4. Notify beta testers with the new download link and update `docs/BUG_TRACKER.md` and `CHANGELOG.md`.

## 4. Emergency Incident Checks

- **Email delivery failing:** Temporarily verify `BREVO_API_KEY` / sender verification in Brevo; check Render logs for `Brevo email delivery failed`.
- **Cloudinary quota or outage:** Uploads return `HTTP 502` safely without corrupting DB rows; inspect Cloudinary Usage dashboard.
- **Exposed secret:** Rotate immediately in Neon / Cloudinary / Brevo / Render (`DJANGO_SECRET_KEY` rotation invalidates existing JWTs cleanly).
