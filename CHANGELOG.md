# Changelog

All notable changes to Free0 will be documented in this file.

## [Unreleased] — Phase 1: Project Foundation

### Added
- Initialized Git repository and root project structure (`backend/`, `mobile/`, `docs/`).
- Added permanent agent guidelines (`AGENTS.md`) and full MVP documentation in `docs/`.
- Initialized Django 5.2 LTS backend with split settings (`base`, `development`, `production`), environment-based PostgreSQL configuration, custom email-based UUID `users.User` model, Django Admin registration, DRF, Simple JWT (with token blacklist), DRF Spectacular OpenAPI/Swagger, and `GET /api/v1/health/`.
- Initialized React Native + Expo + TypeScript mobile app with Expo Router, centralized Free0 design tokens, Axios API client, and a minimal welcome screen displaying dev-only backend connectivity status.
- Added initial automated tests for backend health check and custom user model.
