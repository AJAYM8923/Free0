# Free0 — Environment Configuration Reference

Never commit real `.env` files. Only `.env.example` templates belong in Git.

## 1. Backend Environment Variables (`backend/.env` / Render)

| Variable | Required in Prod? | Example / Safe Placeholder | Purpose |
|---|---|---|---|
| `DJANGO_SETTINGS_MODULE` | Yes | `config.settings.production` | Selects `development` vs `production` settings |
| `DJANGO_SECRET_KEY` | Yes (50+ chars) | `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` | Django signing secret; prod rejects short or `"replace-me"` values |
| `DEBUG` | Yes (`False`) | `False` | Forced `False` in `production.py` |
| `APP_RELEASE` | Recommended | `0.1.0-beta.1` | Tagged in Sentry error events |
| `ALLOWED_HOSTS` | Yes | `free0-api.onrender.com` | Comma-separated hostnames (no `https://`) |
| `DATABASE_URL` | Yes | `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require` | PostgreSQL connection URL (no SQLite fallback) |
| `DB_CONN_MAX_AGE` | Optional | `60` | Persistent DB connection reuse (seconds) |
| `CORS_ALLOWED_ORIGINS` | Recommended | `https://free0-api.onrender.com` | Allowed browser origins (comma-separated) |
| `CSRF_TRUSTED_ORIGINS` | Recommended | `https://free0-api.onrender.com` | Trusted origins for Django Admin CSRF |
| `JWT_ACCESS_MINUTES` | Optional | `15` | Access token lifetime |
| `JWT_REFRESH_DAYS` | Optional | `7` | Refresh token lifetime |
| `SECURE_SSL_REDIRECT` | Optional | `True` | Redirects HTTP → HTTPS except `/api/v1/health/` |
| `SECURE_HSTS_SECONDS` | Optional | `31536000` | HSTS max-age header |
| `USE_CLOUDINARY` | Yes (`True`) | `True` | Routes listing & avatar uploads to Cloudinary |
| `REQUIRE_CLOUDINARY` | Yes (`True`) | `True` | Fails startup if Cloudinary creds are missing in prod |
| `CLOUDINARY_CLOUD_NAME` | Yes | `your_cloud_name` | Cloudinary dashboard value |
| `CLOUDINARY_API_KEY` | Yes | `your_api_key` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | `your_api_secret` | Cloudinary API secret (**never expose to mobile!**) |
| `EMAIL_PROVIDER` | Recommended | `brevo` | `console` \| `brevo` \| `resend` \| `smtp` |
| `DEFAULT_FROM_EMAIL` | Yes (for email) | `Free0 <verified@example.com>` | Verified sender email address |
| `BREVO_API_KEY` | Yes if `brevo` | `xkeysib-...` | Brevo HTTPS REST API key (works on Render Free) |
| `RESEND_API_KEY` | Yes if `resend` | `re_...` | Resend HTTPS API key (requires verified custom domain) |
| `EMAIL_HOST` / `PORT` / `USE_TLS` / `HOST_USER` / `HOST_PASSWORD` | Only if `smtp` | *(local/VPS only)* | Blocked on Render Free web services |
| `SENTRY_DSN` | Recommended | `https://...@o0.ingest.sentry.io/0` | Empty disables Sentry cleanly |
| `SENTRY_ENVIRONMENT` | Recommended | `beta` | `development` \| `beta` \| `production` |
| `LOG_LEVEL` | Optional | `INFO` | Root Python log level |
| `THROTTLE_AUTH_REGISTER` | Optional | `10/hour` | Rate limit for registration |
| `THROTTLE_AUTH_LOGIN` | Optional | `20/hour` | Rate limit for login |
| `THROTTLE_AUTH_REFRESH` | Optional | `60/hour` | Rate limit for token refresh |
| `THROTTLE_AUTH_PASSWORD_RESET` | Optional | `5/hour` | Rate limit for password reset |
| `THROTTLE_MODERATION_REPORT` | Optional | `15/hour` | Rate limit for abuse reports |
| `THROTTLE_EXCHANGE_CREATE` | Optional | `30/hour` | Rate limit for exchange requests |

## 2. Mobile Environment Variables (`mobile/.env` / Expo EAS)

> **Security Rule:** Everything prefixed `EXPO_PUBLIC_` is bundled inside the APK in plain text. **NEVER** store backend secrets, DB passwords, Cloudinary secrets, or email API keys in `EXPO_PUBLIC_*`.

| Variable | Required in Release? | Local Dev Example | Hosted Beta (EAS) Example | Purpose |
|---|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | **Yes (HTTPS only)** | `http://192.168.1.44:8000/api/v1` | `https://free0-api.onrender.com/api/v1` | Backend API base URL. Release builds reject missing, HTTP, localhost, or private LAN URLs. |
| `EXPO_PUBLIC_APP_ENV` | Recommended | `development` | `beta` | Sentry environment tag |
| `EXPO_PUBLIC_RELEASE_LABEL` | Recommended | `0.1.0-beta.1` | `0.1.0-beta.1` | Sentry release tag |
| `EXPO_PUBLIC_SENTRY_DSN` | Recommended | *(empty to disable)* | `https://...@o0.ingest.sentry.io/0` | Public Sentry DSN for mobile crashes |

### Optional EAS Build Secrets (NOT prefixed `EXPO_PUBLIC_`)

Only needed if uploading source maps to Sentry during EAS builds:

- `SENTRY_AUTH_TOKEN` (secret)
- `SENTRY_ORG`
- `SENTRY_PROJECT`
