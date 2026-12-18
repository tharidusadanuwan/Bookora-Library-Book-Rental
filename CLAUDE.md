# CLAUDE.md

## Project Rules
- Monorepo-style structure: `frontend/` and `backend/`.
- Backend: Modular layered architecture (routes, controllers, services, models, middleware, validators, config, utils).
- REST API prefix: `/api/v1`.
- Currency: LKR (integer minor units).
- Rental Period: 14 days (configurable).
- Database: MongoDB/Mongoose (using GridFS for book covers).
- Authentication: JWT + bcrypt + Passport/middleware.
- Strictly adhere to assessment requirements.
- No external image URLs.
- Stop after completing Phase 01.
- Update `docs/PROGRESS.md` after every completed phase.

## Database Protection Rules (permanent)
- All actual book data must be created manually through the admin panel. Do NOT generate or insert sample/dummy/demo/test books or AI-generated records into the application database.
- Do not automatically create customers, categories, rental orders, payments, or book cover images.
- Normal customer registration, checkout, and authorized admin operations must continue working.
- Remove/disable automatic sample-data seeding from application startup if it exists.
- `npm run test` runs only database-free unit tests using mocks (`tests/unit`). Database integration tests (`tests/integration`) require explicit manual authorization via `npm run test:integration` and a separately configured test database (never `bookora_db`).
- Never automatically create a test database or test records without permission.
- Fail-fast: integration tests refuse to connect to `bookora_db` and never fall back to it when test config is missing.
- Do not execute: `dropDatabase`, `dropCollection`, unrestricted `deleteMany`, database reset scripts, seed scripts, bulk data insertion, or migration scripts that modify existing records without permission.
- Do not modify or delete any existing book, category, customer, administrator, order, cart, payment, or image record.
- Preserve GridFS book covers: `bookCovers.files`, `bookCovers.chunks`, `Book.coverImageId` references, existing upload/retrieval/deletion functionality.
- GridFS test files that create temp books/covers (e.g. `backend/src/seeds/verify-gridfs.ts`) are manual-only; never run by default.
- Do not claim database safety unless safeguards have been inspected and verified.
