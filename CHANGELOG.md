# Changelog

All notable changes to Free0 will be documented in this file.

## [Unreleased] — Phase 2: Authentication & Profiles

### Added
- `apps.users.Profile` model (UUID PK, approximate location fields with lat/lon DB check constraints), auto-provision signal, Django Admin inline, and migration `0002_profile`.
- Auth service layer (`apps/users/services.py`) and rate-limited endpoints: `register`, `login`, `refresh`, `logout`, `password-reset`, `password-reset-confirm`.
- User endpoints: `GET/PATCH/DELETE /api/v1/users/me/` (with password confirmation + anonymization on delete) and `GET /api/v1/users/{id}/` (public fields only).
- Mobile auth foundation: `expo-secure-store` token storage, Axios Bearer + single-flight refresh interceptor, minimal Zustand auth store, TanStack Query, React Hook Form + Zod validation, reusable UI primitives, and `(auth)` / `(app)` screens (Welcome, Login, Register, Forgot/Reset Password, Signed-in Home, Edit Profile, Settings with logout & account deletion confirmation).
- Comprehensive backend pytest tests for auth, rate limiting, password reset revocation, profile privacy, and account deletion.

## [Unreleased] — Phase 1: Project Foundation

### Added
- Initialized Git repository and root project structure (`backend/`, `mobile/`, `docs/`).
- Added permanent agent guidelines (`AGENTS.md`) and full MVP documentation in `docs/`.
- Initialized Django 5.2 LTS backend with split settings (`base`, `development`, `production`), environment-based PostgreSQL configuration, custom email-based UUID `users.User` model, Django Admin registration, DRF, Simple JWT (with token blacklist), DRF Spectacular OpenAPI/Swagger, and `GET /api/v1/health/`.
- Initialized React Native + Expo + TypeScript mobile app with Expo Router, centralized Free0 design tokens, Axios API client, and a minimal welcome screen displaying dev-only backend connectivity status.
- Added initial automated tests for backend health check and custom user model.
