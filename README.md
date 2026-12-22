# Free0

**Give. Get. Reuse.** — Community-based item exchange (`SWAP`) and free giveaway (`GIVEAWAY`) marketplace for local communities in Kerala, India.

Built with **Django 5.2 LTS + Django REST Framework + PostgreSQL** (`backend/`) and **React Native + Expo + TypeScript** (`mobile/`).

## Documentation

Read these before making changes:

- [`AGENTS.md`](AGENTS.md) — Permanent rules and engineering guidelines
- [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) — Current phase, completed work, blockers, and next steps
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architectural decision records
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture overview
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — Database schema (implemented + planned)
- [`docs/API_SPECIFICATION.md`](docs/API_SPECIFICATION.md) — REST API specification (`/api/v1/`)
- [`docs/UI_GUIDELINES.md`](docs/UI_GUIDELINES.md) — Brand tokens and UX guidelines
- [`docs/MVP_REQUIREMENTS.md`](docs/MVP_REQUIREMENTS.md) — MVP scope and exclusions
- [`docs/PRODUCTION_READINESS.md`](docs/PRODUCTION_READINESS.md) — Audit status (`AUD-001`–`AUD-012`) & dependency security review
- [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) — Zero-cost Render + Neon + Cloudinary + Brevo + Sentry + EAS APK guide
- [`docs/ENVIRONMENT_CONFIGURATION.md`](docs/ENVIRONMENT_CONFIGURATION.md) — Backend & mobile environment variable reference
- [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) & [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) — QA plan & verified test results
- [`docs/BUG_TRACKER.md`](docs/BUG_TRACKER.md), [`docs/MONITORING_GUIDE.md`](docs/MONITORING_GUIDE.md), [`docs/ROLLBACK_GUIDE.md`](docs/ROLLBACK_GUIDE.md), [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md)

## Repository Structure

```text
Free0/
├── backend/       # Django 5.2 LTS + DRF + PostgreSQL API
├── mobile/        # React Native + Expo SDK 58 + TypeScript app
├── docs/          # Project and technical documentation
├── AGENTS.md
├── CHANGELOG.md
└── README.md
```

## Prerequisites

- Python 3.12+ (and `uv` or `python3-venv`)
- PostgreSQL 16+
- Node.js 20+ (tested on Node v24.24.0) & npm
- Expo Go app on an Android device (or Android Emulator)

## Backend Setup (`backend/`)

1. **Start PostgreSQL and create the local database/user:**
   ```bash
   sudo systemctl start postgresql
   sudo -u postgres psql
   ```
   ```sql
   CREATE USER free0_user WITH PASSWORD 'your_local_password';
   CREATE DATABASE free0_db OWNER free0_user;
   ALTER USER free0_user CREATEDB; -- required by pytest-django to create test DBs
   \q
   ```

2. **Create virtual environment & install dependencies:**
   ```bash
   cd backend
   uv venv .venv --python 3.12
   uv pip install --python .venv/bin/python -r requirements-dev.txt
   ```
   *(Alternatively: `python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements-dev.txt`)*

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set a random `DJANGO_SECRET_KEY`, update `DATABASE_URL` with your PostgreSQL password, and include your machine's LAN IP in `ALLOWED_HOSTS` (e.g., `localhost,127.0.0.1,192.168.1.44`).

4. **Verify, migrate, and create an admin user:**
   ```bash
   source .venv/bin/activate
   python manage.py check
   python manage.py migrate
   python manage.py createsuperuser
   ```

5. **Run the development server (accessible from LAN devices):**
   ```bash
   python manage.py runserver 0.0.0.0:8000
   ```

6. **Useful URLs:**
   - Health check: `http://localhost:8000/api/v1/health/`
   - OpenAPI schema: `http://localhost:8000/api/schema/`
   - Swagger UI: `http://localhost:8000/api/docs/`
   - Django Admin: `http://localhost:8000/admin/`

7. **Run tests:**
   ```bash
   pytest
   ```

## Mobile Setup (`mobile/`)

1. **Install dependencies:**
   ```bash
   cd mobile
   npm install
   ```

2. **Configure API URL:**
   ```bash
   cp .env.example .env
   ```
   - **Physical Android device (same Wi-Fi):** use your dev machine's LAN IP (never `localhost`):
     ```env
     EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000/api/v1
     ```
   - **Android Emulator (AVD):**
     ```env
     EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/v1
     ```
   - **Web on same machine:**
     ```env
     EXPO_PUBLIC_API_URL=http://localhost:8000/api/v1
     ```

3. **Start Expo:**
   ```bash
   npx expo start
   ```

4. **Type-check:**
   ```bash
   npm run typecheck
   ```

## Testing on a Physical Android Device

1. Connect your Android phone and development machine to the **same Wi-Fi network**.
2. Find your dev machine's LAN IP (`ip -4 addr show` on Linux).
3. Put that IP in `backend/.env` under `ALLOWED_HOSTS` and in `mobile/.env` under `EXPO_PUBLIC_API_URL`.
4. Ensure port `8000` is allowed through your firewall if enabled (e.g., `sudo ufw allow 8000/tcp`).
5. Start Django on all interfaces:
   ```bash
   python manage.py runserver 0.0.0.0:8000
   ```
6. Start Expo (`npx expo start`) and scan the QR code with **Expo Go**.
7. Verify the **DEV ONLY · API Health** card on the Free0 welcome screen shows **Backend connected · DB connected**.
