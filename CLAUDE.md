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
