# Free0 — Zero-Cost Beta Deployment Guide

Beginner-friendly step-by-step instructions to deploy **Free0** (`Give. Get. Reuse.`) using verified free tiers (**₹0/month**). Follow steps in order. Never commit `.env` files or paste real secrets into GitHub.

> **Important Free-Tier Caveats**
> - **Render Free** sleeps after **15 minutes of inactivity**; the first request wakes it in **30–60 seconds**. Free0's mobile app displays a subtle `"Waking up the server…"` banner and waits up to 60 seconds without logging users out.
> - **Render Free** blocks outbound SMTP ports **25, 465, and 587**. Free0 uses **Brevo's HTTPS API (`port 443`)** instead.
> - **Brevo without a custom domain:** You can test without buying a domain using a verified sender email, but Gmail/Yahoo may filter unauthenticated messages into Spam. Add a custom domain with SPF/DKIM/DMARC before public Play Store launch.

---

## Step 1: Create a Free Neon PostgreSQL Database

1. Sign up at [https://neon.tech](https://neon.tech) (Free plan: 1 GB storage, 100 CU-hrs/mo, SSL required).
2. Click **Create Project** → Name: `free0-beta` → Region: choose **Singapore** (closest to Kerala, India) → Postgres version **16**.
3. Copy the **Connection String** (Pooled or Direct; keep `?sslmode=require`):
   ```text
   postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Save this value safely — it becomes `DATABASE_URL` on Render.

---

## Step 2: Create a Free Cloudinary Account

1. Sign up at [https://cloudinary.com](https://cloudinary.com) (Free plan: 25 credits/mo).
2. Open the **Dashboard** and copy:
   - **Cloud Name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET`

---

## Step 3: Configure Brevo (HTTPS Password-Reset Email)

1. Sign up at [https://www.brevo.com](https://www.brevo.com) (Free plan: 300 emails/day).
2. Go to **Senders, Domains & Dedicated IPs → Senders** and add + verify a sender email address you control.
3. Go to **SMTP & API → API Keys** → click **Generate a new API key** (copy it immediately — shown once).
4. Record:
   - `EMAIL_PROVIDER=brevo`
   - `DEFAULT_FROM_EMAIL=Free0 <your-verified-sender@example.com>`
   - `BREVO_API_KEY=xkeysib-...`

*(Alternative: `EMAIL_PROVIDER=resend` if you later verify a custom domain on Resend.)*

---

## Step 4: Create a Free Sentry Account (2 Projects)

1. Sign up at [https://sentry.io](https://sentry.io) (Developer Free plan: 5,000 errors/mo, 1 user, 30-day retention).
2. Create **Project 1 (Backend)**: Platform **Django**, name `free0-backend`. Copy the **DSN** → `SENTRY_DSN` on Render.
3. Create **Project 2 (Mobile)**: Platform **React Native**, name `free0-mobile`. Copy the **DSN** → `EXPO_PUBLIC_SENTRY_DSN` in Expo EAS.
4. Keep session replay and performance profiling **disabled** (Free0 already sets `tracesSampleRate=0` and `profilesSampleRate=0`).

---

## Step 5: Prepare & Push the GitHub Repository

1. Review uncommitted changes locally:
   ```bash
   git status
   git diff --stat
   ```
2. Verify **no `.env` files** are staged (`.gitignore` excludes them).
3. Commit and push to GitHub (only when you are ready):
   ```bash
   git add .
   git commit -m "chore: prepare backend and mobile for beta deployment"
   git push origin main
   ```

---

## Step 6: Create the Render Web Service

1. Sign up at [https://render.com](https://render.com) and connect your GitHub account.
2. Click **New → Blueprint** and select the `Free0` repository. Render reads [`render.yaml`](../render.yaml) automatically:
   - **Root Directory:** `backend`
   - **Plan:** `Free`
   - **Build Command:** `./build.sh`
   - **Start Command:** `gunicorn config.wsgi:application --workers 1 --threads 4 --timeout 120 --access-logfile - --error-logfile -`
   - **Health Check Path:** `/api/v1/health/`
3. *(Manual alternative if not using Blueprint)*: create a **Web Service** with the exact settings above.

---

## Step 7: Configure Backend Environment Variables on Render

Generate a strong 64-character secret key locally:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Fill in every `sync: false` variable in Render → **Environment**:

| Key | Value |
|---|---|
| `DJANGO_SECRET_KEY` | Output of `secrets.token_urlsafe(48)` |
| `ALLOWED_HOSTS` | `free0-api.onrender.com` (exact Render hostname, no `https://`) |
| `DATABASE_URL` | Neon PostgreSQL connection string (with `?sslmode=require`) |
| `CORS_ALLOWED_ORIGINS` | `https://free0-api.onrender.com` (comma-separated if adding a web URL later) |
| `CSRF_TRUSTED_ORIGINS` | `https://free0-api.onrender.com` |
| `CLOUDINARY_CLOUD_NAME` | From Step 2 |
| `CLOUDINARY_API_KEY` | From Step 2 |
| `CLOUDINARY_API_SECRET` | From Step 2 |
| `EMAIL_PROVIDER` | `brevo` (already set by `render.yaml`) |
| `DEFAULT_FROM_EMAIL` | `Free0 <your-verified-sender@example.com>` |
| `BREVO_API_KEY` | From Step 3 |
| `SENTRY_DSN` | Backend DSN from Step 4 |

---

## Step 8: Deploy Django Backend

Click **Apply / Deploy** in Render. During build, `backend/build.sh` runs automatically:

1. `pip install --upgrade pip`
2. `pip install -r requirements.txt`
3. `python manage.py collectstatic --no-input`
4. `python manage.py migrate --no-input`
5. `python manage.py seed_categories` *(idempotent — keeps exactly 11 categories)*

Watch the **Logs** tab until you see Gunicorn listening and the health check returning `200`.

---

## Step 9: Verify Migrations, Categories & Create Admin User

Open Render → **Shell** (if unavailable on Free plan, run locally against the Neon `DATABASE_URL` temporarily — never save Neon URL in `.env`):

```bash
python manage.py showmigrations
python manage.py shell -c "from apps.categories.models import Category; print(Category.objects.count())"
python manage.py createsuperuser
```

Expected category count: **`11`**.

---

## Step 10: Test Hosted APIs

Replace `<HOST>` with your Render URL (e.g., `free0-api.onrender.com`):

```bash
# 1. Health check (expect HTTP 200 {"status":"ok","database":"ok"})
curl -i https://<HOST>/api/v1/health/

# 2. Categories (expect HTTP 200 with 11 categories)
curl -s https://<HOST>/api/v1/categories/ | python3 -m json.tool

# 3. Swagger docs (open in browser)
# https://<HOST>/api/docs/

# 4. Django Admin (sign in with superuser from Step 9)
# https://<HOST>/admin/
```

Also register a test user via Swagger, upload a listing image, confirm the returned `image_url` starts with `https://res.cloudinary.com/`, and test password reset email delivery.

---

## Step 11: Configure Mobile Production API URL

Do **not** hardcode your Render URL into Git. Instead, set Expo EAS environment variables (Step 12–13):

- `EXPO_PUBLIC_API_URL=https://<HOST>/api/v1` *(must be HTTPS, no trailing slash)*
- `EXPO_PUBLIC_APP_ENV=beta`
- `EXPO_PUBLIC_RELEASE_LABEL=0.1.0-beta.1`
- `EXPO_PUBLIC_SENTRY_DSN=<mobile DSN from Step 4>`

> Never put `DJANGO_SECRET_KEY`, `DATABASE_URL`, `CLOUDINARY_API_SECRET`, or `BREVO_API_KEY` in `EXPO_PUBLIC_*`!

---

## Step 12: Create / Configure Expo Account & EAS CLI

```bash
npm install -g eas-cli
eas login
cd /home/ajay/Harwex/Free0/mobile
eas init
```

*(Note: `eas init` links the project and adds `extra.eas.projectId` to `mobile/app.json`.)*

Set the preview environment variables on Expo (or in the Expo dashboard under **Environment Variables → preview**):

```bash
eas env:create --environment preview --name EXPO_PUBLIC_API_URL --value "https://<HOST>/api/v1" --visibility plaintext
eas env:create --environment preview --name EXPO_PUBLIC_SENTRY_DSN --value "<MOBILE_SENTRY_DSN>" --visibility plaintext
```

*(Optional for Sentry source map upload during EAS builds: create a Sentry Auth Token and set `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` as **secret** EAS env vars.)*

---

## Step 13: Generate the Standalone Android APK

Only run when approved:

```bash
cd /home/ajay/Harwex/Free0/mobile
eas build --platform android --profile preview
```

Let EAS generate and manage the Android keystore automatically (keep the same keystore across all future releases!). When finished (~10–20 min on free queue), Expo provides a download URL and QR code for the `.apk`.

---

## Step 14: Install the APK on a Physical Android Device

1. Open the EAS build link or scan the QR code on the Android phone.
2. Download the `.apk` file.
3. Tap the file and allow **"Install unknown apps"** for your browser if prompted.
4. Confirm Free0 launches **without** Expo Go, Metro, or your laptop running.

---

## Step 15: Monitor Backend Errors & Mobile Crashes

- **Sentry:** Check `free0-backend` (`environment: beta`) and `free0-mobile` (`environment: beta`, `release: 0.1.0-beta.1`). Verify no PII/tokens appear in event payloads.
- **Render:** Check **Logs** tab for HTTP status codes, Gunicorn worker crashes, and email/Cloudinary error class names.

---

## Step 16: Record & Fix Bugs

1. Log every tester issue in [`docs/BUG_TRACKER.md`](BUG_TRACKER.md) (and optionally GitHub Issues).
2. Reproduce → identify root cause → smallest fix → regression test → re-run pytest / typecheck.

---

## Step 17: Redeploy Backend Updates

```bash
git add .
git commit -m "fix: describe backend fix"
git push origin main
```

Render auto-deploys from `main`, runs `build.sh`, and checks `/api/v1/health/`.

---

## Step 18: Generate Updated APK Releases

1. Increment `android.versionCode` in `mobile/app.json` (e.g., `1` → `2`).
2. Update `extra.releaseLabel` (and `eas.json` preview `EXPO_PUBLIC_RELEASE_LABEL`) to `0.1.0-beta.2`.
3. Run:
   ```bash
   cd /home/ajay/Harwex/Free0/mobile
   eas build --platform android --profile preview
   ```
4. Share the new APK link; Android updates cleanly in-place because `package` (`com.free0.app`) and the EAS keystore remain identical.

---

## Step 19: Roll Back a Failed Release

See [`docs/ROLLBACK_GUIDE.md`](ROLLBACK_GUIDE.md) for full Render rollback, database migration caution, and APK rollback procedures.
