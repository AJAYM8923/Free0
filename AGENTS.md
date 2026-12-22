# AGENTS.md — Free0 Development Instructions

This file provides permanent instructions for AI coding agents working in the **Free0** repository. Treat the project documentation inside `docs/` as the source of truth before modifying code.

## Project Identity

- **Name:** Free0 (`Give. Get. Reuse.`)
- **Type:** Community-based item exchange (SWAP) and free giveaway (GIVEAWAY) marketplace.
- **Initial platform:** Android (React Native + Expo + TypeScript).
- **Backend:** Python, Django (5.2 LTS), Django REST Framework, PostgreSQL.
- **Initial target market:** Local communities in Kerala, India.
- **Initial budget:** ₹0 (free tiers and local development only — never add paid services or purchase anything without explicit approval).
- **Architecture:** Modular monolithic REST API backend + separate mobile frontend in a single repository.

## Mandatory Reading Before Work

Before starting any task or phase, read:
1. `docs/DEVELOPMENT_PROGRESS.md` — current phase, completed work, blockers, and next tasks.
2. `docs/DECISIONS.md` — recorded architectural decisions and trade-offs.
3. Relevant spec docs (`docs/ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_SPECIFICATION.md`, `docs/UI_GUIDELINES.md`, `docs/MVP_REQUIREMENTS.md`).

## Architectural & Scope Rules

- **No MVP scope creep:** Do NOT implement rentals, online payments, payment gateways, security deposits, refunds, delivery integration, subscriptions, ads, AI recommendations, paid SMS OTP, microservices, Kubernetes, or public iOS release unless explicitly approved.
- **Database:** PostgreSQL only. Do NOT silently switch to SQLite for development or testing.
- **Custom User model:** `users.User` (UUID PK, email login) is set via `AUTH_USER_MODEL` before initial migrations.
- **Public IDs:** Use UUIDs for public-facing resource identifiers.
- **API versioning:** All application endpoints live under `/api/v1/` (OpenAPI schema at `/api/schema/` and Swagger UI at `/api/docs/`).
- **Business logic:** Put complex business logic in service functions/classes, not bloated views or serializers.
- **Transactions & locking:** Use `transaction.atomic()` and `select_for_update()` for reservation and exchange status transitions.
- **Media:** Store image URLs and storage IDs in PostgreSQL, never binary image blobs.
- **Modular growth:** Create apps and files incrementally as needed for the active phase. Do not scaffold empty placeholder modules for future phases.

## Security Rules

- Never hardcode credentials, tokens, or secrets.
- Never commit `.env` files. Keep `.env.example` updated with safe placeholder values.
- Never enable `DEBUG=True` in production.
- Use short-lived JWT access tokens with refresh rotation and blacklisting.
- Store mobile auth tokens in `expo-secure-store`, never plain `AsyncStorage`.
- Never place backend secrets in `EXPO_PUBLIC_*` mobile environment variables.
- Enforce ownership and object-level permissions on every protected endpoint.
- Never expose exact residential addresses or exact coordinates publicly.
- Validate uploaded image types and sizes on the backend (and keep `Pillow>=13.0` patched).
- Route production media uploads through Cloudinary (`USE_CLOUDINARY=True`); never rely on ephemeral hosting disks for user media.
- Use HTTPS email APIs (`BrevoHTTPSBackend` / `ResendHTTPSBackend`) on Render Free (outbound SMTP ports 25/465/587 are blocked).
- Keep Sentry configured with `sendDefaultPii=False`, `tracesSampleRate=0`, `profilesSampleRate=0`, and strict PII/secret scrubbing.
- Never run `npm audit fix --force` against Expo SDK dependencies.
- Never push to Git remotes, create external cloud resources, or initiate EAS cloud builds without explicit user approval.

## Backend & Frontend Standards

- **Backend:** Follow PEP 8, use type hints where helpful, avoid N+1 queries (`select_related`/`prefetch_related`), store UTC timezone-aware datetimes, write `pytest`/`pytest-django` tests for endpoints, permissions, and business rules.
- **Mobile:** Strict TypeScript (avoid `any`), functional components, modular screens, TanStack Query for server state, Zustand only for client-side state, Axios API client reading `EXPO_PUBLIC_API_URL`.
- **Android physical device testing:** Use the dev machine's LAN IP (not `localhost`/`127.0.0.1`) in `mobile/.env`.

## Workflow & Quality Rules

- Inspect existing files and environment before making changes.
- Implement one development phase at a time and explain the plan before major changes.
- Do not fabricate test results. Clearly distinguish what is **implemented**, **tested**, and **unverified/blocked**.
- Do not push to Git remotes without explicit user authorization.
- Do not run destructive database commands without approval.
- Update `docs/DEVELOPMENT_PROGRESS.md` and `docs/DECISIONS.md` whenever significant changes or decisions happen.
- Follow conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
