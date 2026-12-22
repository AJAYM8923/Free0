# Free0 — Technology Stack

## Mobile Frontend (`mobile/`)

| Concern | Technology | Phase Introduced |
| --- | --- | --- |
| Framework | React Native + Expo | Phase 1 |
| Language | TypeScript (strict) | Phase 1 |
| Routing | Expo Router | Phase 1 |
| HTTP Client | Axios | Phase 1 |
| Styling | Design tokens (`constants/theme.ts`) / NativeWind | Phase 1 (tokens), Phase 2+ (NativeWind if adopted) |
| Server State | TanStack Query | Phase 2 |
| Client State | Zustand | Phase 2 |
| Forms & Validation | React Hook Form + Zod | Phase 2 |
| Token Storage | Expo SecureStore | Phase 2 |
| Media & Device APIs | Expo ImagePicker, Expo Location, Expo Notifications | Phase 3+ |

## Backend (`backend/`)

| Concern | Technology |
| --- | --- |
| Language | Python 3.12+ |
| Web Framework | Django 5.2 LTS |
| API Framework | Django REST Framework |
| Auth | `djangorestframework-simplejwt` (with `token_blacklist`) |
| Filtering | `django-filter` |
| API Docs | `drf-spectacular` (OpenAPI 3 + Swagger UI) |
| CORS | `django-cors-headers` |
| Config | `django-environ` |
| Database | PostgreSQL (via `psycopg[binary]`) |
| Images | Pillow (validation/processing) + Cloudinary (hosted MVP) |
| Admin / Moderation | Django Admin |
| Testing | `pytest`, `pytest-django` |

## Future Backend Technologies (Only When Required)

- Django Channels + Uvicorn (WebSockets)
- Redis (caching / broker)
- Celery (background jobs)
- PostGIS (advanced geospatial queries)
- Nginx (reverse proxy)
- Docker (containerization)

## Free-Tier Infrastructure (Planned for Phase 9)

- Git & GitHub (source control)
- Render free tier (Django backend)
- Neon free tier (PostgreSQL)
- Cloudinary free tier (image storage)
- Expo EAS (Android APK builds)
- Firebase Cloud Messaging (push notifications when required)

*Note: Verify free-tier availability and limits before deployment.*
