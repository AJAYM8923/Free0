# Free0 — Monitoring & Diagnostics Guide

## 1. Sentry Setup (Free Developer Plan)

- **Quota:** 5,000 error events / month, 1 user, 30-day retention, excess dropped (no automatic billing).
- **Projects:** `free0-backend` (Django) and `free0-mobile` (React Native).
- **Disabled paid/heavy features:** `tracesSampleRate = 0`, `profilesSampleRate = 0`, `sendDefaultPii = false`, no session replay, `enableAutoSessionTracking = false` (mobile).

### Strict PII & Secret Scrubbing

Both [`backend/common/sentry.py`](../backend/common/sentry.py) and [`mobile/services/sentry.ts`](../mobile/services/sentry.ts) scrub:

- Request headers: `Authorization`, `Cookie`, `Set-Cookie`, `X-Api-Key`, `Api-Key`
- Request bodies, extras, and mobile breadcrumbs: `password`, `password_confirm`, `new_password`, `new_password_confirm`, `access`, `refresh`, `token`, `email`, `content` (chat messages), `latitude`, `longitude`, `secret`
- Cookies and query strings: replaced with `[Filtered]`
- User object: keeps opaque UUID `id` only (drops `email`, `ip_address`, `username`)

### Graceful Degradation

If `SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN` is blank or Sentry is unreachable, app startup and requests proceed normally without throwing.

## 2. Render Logs

In Render → `free0-api` → **Logs**, review:

- Gunicorn access & error logs (`--access-logfile - --error-logfile -`)
- Safe error class names only for Cloudinary/Brevo failures (no API keys or recipient email addresses logged)
- Health check status (`/api/v1/health/` returning `200 OK`)

## 3. Triage Checklist

1. Check Sentry for unhandled 5xx or JS crashes grouped by `release` (`0.1.0-beta.1`) and `environment` (`beta`).
2. Confirm no PII leaked into the Sentry event JSON.
3. Log actionable bugs in [`docs/BUG_TRACKER.md`](BUG_TRACKER.md) with device, Android version, and reproduction steps.
4. Watch monthly quotas on Render (750 hrs), Neon (100 CU-hrs / 1 GB), Cloudinary (25 credits), Brevo (300/day), and Sentry (5,000 events).
