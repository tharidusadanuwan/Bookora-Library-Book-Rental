# Architecture Overview

## Project Structure

A monorepo-style MERN stack application:

```
library-book-rental/
├── backend/          # Express.js + TypeScript + MongoDB
│   ├── src/
│   │   ├── config/           # env.ts, logger.ts, swagger.ts
│   │   ├── controllers/      # HealthController
│   │   ├── middleware/       # error, logger, not-found, request-id
│   │   ├── routes/           # apiRouter, healthRoutes
│   │   ├── utils/            # ApiError, ApiResponse
│   │   ├── types/            # express augmentations
│   │   └── app.ts / server.ts
│   ├── tests/                # Supertest integration tests
│   ├── tsconfig.json
│   ├── package.json
│   └── package-lock.json
├── frontend/               # React + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── api/              # apiClient, axios instance
│   │   ├── components/       # Navbar, Footer, Container, LoadingSpinner,
│   │   │   # ErrorMessage, EmptyState
│   │   ├── config/           # env.ts
│   │   ├── layouts/          # MainLayout
│   │   ├── pages/            # BookCatalogPage, BookDetailsPage,
│   │   │   # LoginPage, RegisterPage, CartPage, CheckoutPage,
│   │   │   # OrderSuccessPage, NotFoundPage
│   │   └── routes/           # AppRouter
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example
├── docs/                     # Assessment documentation
│   ├── ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DESIGN.md
│   ├── SECURITY_DESIGN.md
│   ├── REQUIREMENTS.md
│   ├── DEVELOPMENT_PLAN.md
│   ├── PROGRESS.md
│   └── ENV_AUDIT.md
├── .gitignore
├── CLAUDE.md
├── README.md
└── requirements/assignment.pdf
```

## Database Design

- **users**: `_id`, `name`, `email` (unique), `passwordHash`, `role`, `createdAt`, `updatedAt`
- **books**: `_id`, `title`, `author`, `description`, `category`, `format`, `availability` (count), `rentalFee` (LKR minor units), `coverImageId` (GridFS _id), `createdAt`, `updatedAt`
- **carts**: `_id`, `userId`, `items` (`bookId`, `quantity`, `format`)
- **rental_orders**: `_id`, `userId`, `items` (`bookId`, `format`, `priceAtRental`), `status`, `total`, `orderDate`, `returnDate`
- **GridFS**: cover image files and chunks stored separately from document metadata

**Currency**: LKR integer minor units (e.g., 500.00 → 50000).
**Rental period**: 14 days (configurable).
**Concurrency**: Atomic updates on book inventory using `findAndModify` with inventory condition.

## API Design

**Base URL**: `/api/v1`

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/health` | Public | Health check |
| GET | `/api/docs` | Public | Swagger UI (dev only) |

Authentication routes (Phase 04+):
- POST `/auth/register`
- POST `/auth/login`
- GET `/auth/me`

Book routes (Phase 04+):
- GET `/books` (search, filters, pagination)
- GET `/books/:id`

Cart & Order routes (Phase 05+):
- GET `/cart`
- POST `/cart`
- POST `/checkout`
- GET `/orders`

Security:
- bcrypt password hashing (12 rounds)
- JWT-based authentication
- Helmet security headers
- Rate limiting (300 req/15 min)
- CORS allowlist matching frontend origin (http://localhost:5173)
- Input validation via Zod

## Frontend Stack

- React 19.3.1 + Vite 8.4.3 + TypeScript 5.8.3
- React Router 7.18.7
- Tailwind CSS 4.3.5 (Vite plugin)
- Axios 1.22.0
- Lucide React 1.92.0
- Oxlint 1.98.0
- Prettier 3.10.3

**Routes**:
- `/` — BookCatalogPage
- `/books/:id` — BookDetailsPage
- `/login` — LoginPage
- `/register` — RegisterPage
- `/cart` — CartPage
- `/checkout` — CheckoutPage
- `/orders/:id/success` — OrderSuccessPage
- `*` — NotFoundPage

**Design principles**: clean neutral background, muted green accent, accessible focus states, responsive layout, minimal shadows, semantic HTML.

## Security

- bcrypt password hashing (12 rounds)
- JWT expiration configurable (default 1 hour)
- JWT verified via Auth middleware
- Safe token handling: HTTP-only cookies or secured Authorization header
- Environment variable protection via Zod validation
- CORS restricted to frontend origin only
- Rate limiting to prevent abuse
- Helmet headers (CSP, X-DNS-Prefetch-Control, X-Frame-Options, X-Content-Type-Options, referrer-Policy)
- File upload validation (MIME type + max size) via Multer + GridFS
- No external book cover URLs — all images served through GridFS API
- Error responses never expose internal details in production
- MongoDB query injection prevention via Mongoose schema typing

## Development Workflow

**npm scripts** (backend):
- `npm run dev` — tsx watch src/server.ts
- `npm run build` — tsc -p tsconfig.json
- `npm run start` — node dist/server.js
- `npm run typecheck` — tsc --noEmit -p tsconfig.test.json
- `npm run lint` — eslint src tests jest.config.ts
- `npm run format` — prettier --write
- `npm run format:check` — prettier --check
- `npm run test` — node --experimental-vm-modules node_modules/jest/bin/jest.js
- `npm run test:watch` — jest --watch
- `npm run test:coverage` — jest --coverage

**npm scripts** (frontend):
- `npm run dev` — vite
- `npm run build` — tsc -b && vite build
- `npm run preview` — vite preview
- `npm run lint` — oxlint
- `npm run typecheck` — tsc --noEmit
- `npm run format` — prettier --write
- `npm run format:check` — prettier --check

## Current Phase Status

| Phase | Status |
|-------|--------|
| 01 — Architecture & Planning | ✅ Completed |
| 02 — React Frontend | ✅ Completed |
| 03 — Express Backend | ✅ Completed |
| 04 — MongoDB Configuration | Not started |
| 05 — Cart & Order System | Not started |
| 06 — Frontend Integration | Not started |
| 07 — Testing & Finalization | Not started |

## Assignment Requirement Mapping

| # | Requirement | Implemented |
|---|-------------|-------------|
| 1 | User registration & login | Pending (Phase 04+) |
| 2 | Password hashing using bcrypt | Pending (Phase 04+) |
| 3 | JWT-based authentication | Pending (Phase 04+) |
| 4 | Book catalog & detail page | ✅ Frontend (Phase 02) + API ready (Phase 03) |
| 5 | 20 seeded books | Pending (Phase 04) |
| 6 | Book cover uploads (GridFS) | Pending (Phase 04+) |
| 7 | No external book cover URLs | ✅ Frontend enforced |
| 8 | Search by title, author, description | Pending (Phase 04+) |
| 9 | Category/format/availability filters | Pending (Phase 04+) |
| 10 | Pagination | Pending (Phase 04+) |
| 11 | Guest & authenticated rental carts | Pending (Phase 04+) |
| 12 | Persistent cart for registered users | Pending (Phase 04+) |
| 13 | Cart quantity updates & removal | Pending (Phase 04+) |
| 14 | Mock checkout | Pending (Phase 04+) |
| 15 | Rental orders stored in MongoDB | Pending (Phase 04+) |
| 16 | Confirmation emails (Nodemailer) | Pending (Phase 04+) |
| 17 | Basic React frontend | ✅ Completed (Phase 02) |
| 18 | Complete README & setup | ✅ Completed (Phase 01–03) |
