# Free0 — Architectural Decision Records

## ADR-001: Modular Monolithic Architecture in a Monorepo
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Use a single Git repository with `backend/` (modular Django monolith) and `mobile/` (Expo React Native app).
- **Reason:** Zero-budget MVP developed by a small team benefits from simple deployment, atomic database transactions, low operational overhead, and clear app boundaries so modules can be extracted later if needed.
- **Alternatives Considered:** Microservices (rejected — unnecessary complexity and hosting cost), separate repos (rejected — slows MVP iteration and API contract sync).

## ADR-002: Django 5.2 LTS Over Django 4.2 LTS / 6.x
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Pin Django to the 5.2 LTS release series (`>=5.2,<5.3`).
- **Reason:** Django 4.2 LTS reached EOL in April 2026. Django 5.2 LTS receives security and bug fixes through April 2028 and has mature ecosystem compatibility with DRF, Simple JWT, `django-filter`, and `drf-spectacular`.
- **Alternatives Considered:** Django 4.2 LTS (rejected — past EOL), non-LTS releases (rejected — shorter support window).

## ADR-003: UUID Primary Key and Email Login on Custom User Model
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Define `users.User` with `id = UUIDField(primary_key=True, default=uuid.uuid4, editable=False)` and `USERNAME_FIELD = "email"` before running the first migration.
- **Reason:** Avoids enumerating sequential user IDs in public APIs, matches the project requirement for UUID public identifiers, and eliminates painful mid-project `AUTH_USER_MODEL` migrations.
- **Alternatives Considered:** Integer PK + separate `public_id` UUID (viable for very large scale, but extra join/lookup complexity unnecessary for Free0's MVP).

## ADR-004: Enable `token_blacklist` in Phase 1
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Include `rest_framework_simplejwt.token_blacklist` in `INSTALLED_APPS` alongside Simple JWT configuration from Phase 1.
- **Reason:** Enables secure logout and refresh token rotation with blacklisting in Phase 2 while keeping initial database migrations clean.

## ADR-005: PostgreSQL-Only Database Policy
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Configure PostgreSQL exclusively via `DATABASE_URL` / `DB_*` environment variables using `psycopg[binary]` and do not fall back to SQLite.
- **Reason:** Preserves parity with production (Neon PostgreSQL) and ensures constraints, partial unique indexes, and `select_for_update()` locking behave accurately.
- **Alternatives Considered:** SQLite fallback (rejected — hides locking/constraint bugs and violates project requirements).

## ADR-006: Defer NativeWind, TanStack Query, and Zustand Until Phase 2
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** In Phase 1, keep mobile dependencies strictly minimal (Expo, Expo Router, TypeScript, Axios, safe-area context, expo-constants, expo-status-bar) and style the welcome screen using centralized `constants/theme.ts` tokens with `StyleSheet`.
- **Reason:** Follows the Phase 1 instruction to install only required dependencies, keeps the foundation clean and fast to verify on Node 24, and lets us adopt NativeWind/TanStack Query/Zustand/RHF/Zod cleanly in Phase 2 when actual forms, server caching, and multi-screen UI are built.

## ADR-007: `GET /api/v1/health/` Reports Real Database Connectivity
- **Date:** 2026-12-22
- **Status:** Accepted
- **Decision:** Execute a lightweight `SELECT 1` database check inside the health endpoint, returning HTTP `200` when healthy and HTTP `503` when PostgreSQL is unreachable.
- **Reason:** Useful for both local setup verification and Render uptime/readiness checks without exposing sensitive error details or credentials.
