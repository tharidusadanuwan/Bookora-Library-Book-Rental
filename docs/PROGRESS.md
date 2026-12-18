## Phase 21: Nodemailer Rental Confirmation Email ✅

- Installed `nodemailer` (runtime) and `@types/nodemailer` (dev).
- Extended `backend/src/config/env.ts` with `EMAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM_NAME`, `EMAIL_FROM_ADDRESS`.
  - Email disabled by default (`EMAIL_ENABLED=false`).
  - SMTP credentials required only when `EMAIL_ENABLED=true` (zod `superRefine`).
  - Boolean env parsing handles `"false"`/`"true"` correctly — string `"false"` does not become `true`.
  - SMTP port (587/465) and email address validation via zod.
- Updated `backend/.env.example` with safe placeholders (no real credentials).
- Updated `backend/src/config/logger.ts` to redact `SMTP_PASS`, `SMTP_USER`, `SMTP_HOST`.
- Created `backend/src/config/email.ts` — reusable cached Nodemailer transporter, safe `verifyEmailTransporter()`, disabled email mode, no SMTP requirement for startup.
- Created `backend/src/templates/rental-confirmation.template.ts` — responsive HTML + plain-text rental confirmation email with Bookora branding (#0e4b53 / #0f6e6a / #f5f7f8 / #c4d7d1), inline CSS, escaped dynamic content, currency formatted once from minor units to LKR, dates in Asia/Colombo timezone, pending-collection / active rental display.
- Created `backend/src/services/email.service.ts` — `sendRentalConfirmationEmail()` returning `{ delivery: "sent"|"skipped"|"failed" }`, graceful disabled mode, no unhandled exceptions.
- Updated `backend/src/routes/order.routes.ts` — best-effort confirmation email sent post-commit, only for new orders, never inside transaction, never breaks checkout on SMTP failure.
- Created `backend/tests/unit/email.test.ts` — isolated unit tests covering template rendering, currency formatting, HTML escaping, pending collection content, active rental content, disabled email mode, and empty email skip.
- Verified: `npm run typecheck`, `npm run build`, `npm run lint` (on changed files), targeted email unit tests all pass.
- No database records modified, no sample data inserted, no seed scripts run, no real emails sent, no frontend changes.

Status: Completed.
# Project Progress

## Phase 01: Project Architecture and Planning
- [x] Task 1 — Environment audit
- [x] Task 2 — Project structure
- [x] Task 3 — Database architecture
- [x] Task 4 — API architecture
- [x] Task 5 — Security architecture
- [x] Task 6 — Project documentation
- [x] Task 7 — Development rules

Status: Completed.

## Phase 02: React Frontend Initialization
- [x] Vite + React + TypeScript scaffolded in `frontend/`
- [x] Dependencies installed and verified
- [x] TypeScript strict mode enabled
- [x] Tailwind CSS v4 configured with Vite plugin
- [x] Axios API client & environment configuration
- [x] React Router & shared layout components
- [x] Page scaffolds (catalog, details, auth, cart, checkout, success, 404)
- [x] Production build & tests pass

Status: Completed.

## Phase 03: Express Backend Initialization
- [x] Backend npm package initialized (`library-book-rental-backend`)
- [x] `private` corrected to `true` (Boolean) in `package.json`
- [x] Dependencies installed: express, dotenv, zod, cors, helmet, express-rate-limit, pino, pino-http, swagger-ui-express, TypeScript, Jest, Supertest
- [x] TypeScript configuration (`tsconfig.json` / `tsconfig.test.json`) with NodeNext module resolution and strict checks
- [x] Modular layered architecture (`src/config`, `src/controllers`, `src/middleware`, `src/routes`, `src/utils`, `src/types`)
- [x] Zod environment validation at runtime (`src/config/env.ts`)
- [x] Pino structured request/error logging with sensitive header redaction (`src/config/logger.ts`, `src/middleware/logger.middleware.ts`)
- [x] Standard API response & error handling utilities (`ApiResponse.ts`, `ApiError.ts`, `error.middleware.ts`, `not-found.middleware.ts`, `request-id.middleware.ts`)
- [x] Health check endpoint (`GET /api/v1/health`) reporting process uptime and database status
- [x] Swagger UI documentation at `/api/docs` (OpenAPI 3.x, dev-only with Helmet CSP compatibility)
- [x] Graceful shutdown handling (SIGINT/SIGTERM, 10s timeout, MongoDB close extension point)
- [x] Comprehensive Jest + Supertest integration test suite (16 tests, 83%+ coverage)
- [x] npm scripts configured (`dev`, `build`, `start`, `typecheck`, `lint`, `format`, `format:check`, `test`, `test:watch`, `test:coverage`)
- [x] Verification: typecheck/lint/format/build/tests all pass

Status: Completed.

## Phase 04: MongoDB Atlas Integration
- [x] Mongoose v9.13.5 installed and Zod-validated environment config
- [x] MongoDB Atlas free cluster (BookoraCluster, AWS Mumbai, bookora_db)
- [x] Application user (bookora_user, readWrite on bookora_db) with IP access list
- [x] `backend/src/config/env.ts` extended with MONGODB_URI, MONGODB_DB_NAME, MONGODB_SERVER_SELECTION_TIMEOUT_MS
- [x] `backend/.env.example` updated with safe placeholder credentials
- [x] `backend/src/config/database.ts` created — Mongoose connection with status tracking, ping, error redaction, disconnect
- [x] `backend/src/app.ts` — connects to MongoDB before HTTP server starts; exits cleanly on failure
- [x] `backend/src/server.ts` — separates app construction from server startup; closes Mongoose connection on graceful shutdown
- [x] `backend/src/controllers/health.controller.ts` — `GET /api/v1/health` reports actual Mongoose connection state; `GET /api/v1/health/ready` returns 200 when DB is connected/pingable, 503 otherwise
- [x] `backend/src/config/swagger.ts` — documented both `/health` and `/health/ready` endpoints with correct response schemas
- [x] `backend/tests/health.test.ts` — 16 unit tests (no live DB required)
- [x] Atlas verified: connection successful, database ping OK
- [x] npm audit: 18 moderate vulnerabilities in devDependencies only; 0 high/critical in production dependencies
- [x] All mandatory checks pass: typecheck, lint, format, build, test

Status: Completed.

## Phase 05: Database Models and Indexes
- [x] User model with unique normalized email index, required fields, passwordHash excluded from default queries
- [x] Book model with category enum (Fiction/Non-Fiction/Academic/Comics), format Map with inventory validation, available ≤ total constraint
- [x] Cart model with one cart per user, positive integer quantities
- [x] Order model with orderItems snapshots, rental fee in LKR minor units, default 14-day rental period
- [x] GridFS bucket config `bookCovers` ready

Status: Completed.

## Phase 06: Security and Input Validation
- [x] **Task 01 — Phase 05 corrections**:
  - Fixed Cart duplicate-item constraint: removed invalid multikey unique index; replaced with `pre('validate')` hook enforcing unique (bookId, format) per cart.
  - Order: added missing order-level `totalFee` (integer LKR minor units) with integer validators; added `{ userId: 1, orderDate: -1 }` index; fixed `dueDate` to use `rentalPeriodDays`.
  - Book: verified categories (Fiction/Non-Fiction/Academic/Comics), formats Map (Hardcover/Paperback/E-Book via validation layer), inventory `available ≤ total`.
  - User: `passwordHash` has `select: false` + `toJSON` transform deleting it and `__v`; timestamps managed by Mongoose.
  - DB permission note: Atlas app user (`readWrite` on `bookora_db`) can ping/read but collection creation requires the `createCollection` privilege not included in the standard readWrite role on this cluster — ping/connectivity verified live in Phase 04; write paths deferred to admin-seeded collections in later phases. No live order/cart writes were used for unit tests (DB-independent).

- [x] **Task 02 — Request validation** (`src/validators/request.validators.ts`, `src/middleware/validate.middleware.ts`):
  - Reusable Zod `validate({ body, query, params })` middleware; replaces `req.body/query/params` with parsed values; errors → `ApiError.badRequest("VALIDATION_ERROR")` with issue paths.
  - Schemas: `registerSchema`, `loginSchema` (email trimmed/lowercased), `objectIdSchema` (24-hex), `bookQuerySchema` (strict: search, category enum, format enum, availability `all|available`, page/limit with coercion), `cartItemSchema` (positive integer quantity), `paginationSchema`.

- [x] **Task 03 — Password security** (`src/utils/password.ts`):
  - bcrypt `hashPassword`/`comparePassword` using `BCRYPT_SALT_ROUNDS` (default 12, range 10–15).
  - `validatePasswordPolicy`: ≥8 chars, ≤72 UTF-8 bytes (byte-length checked, multibyte-safe). Never logs passwords/hashes.

- [x] **Task 04 — JWT** (`src/utils/jwt.ts`, `src/config/env.ts`):
  - Installed `jsonwebtoken@9.0.3` (+ `@types/jsonwebtoken`), `bcrypt@6.0.0` (+ `@types/bcrypt`).
  - Env: `JWT_SECRET` (≥32 chars, dev-only default), `JWT_EXPIRES_IN` (default `1h`), `BCRYPT_SALT_ROUNDS` (default 12).
  - `signToken`/`verifyToken` with explicit `HS256` allowlist; payload only `{ sub, email }`; `TokenExpiredError` → `TOKEN_EXPIRED`, others → `TOKEN_INVALID` (401). No passwords/hashes in claims.

- [x] **Task 05 — Auth middleware** (`src/middleware/auth.middleware.ts`):
  - `requireAuth`: Bearer extraction, `TOKEN_MISSING`/`TOKEN_INVALID`/`TOKEN_EXPIRED` (401), validates `sub`+`email`, attaches `req.user = { userId, email }`. Strict TS via Express `Request` augmentation. No internal error leakage.

- [x] **Task 06 — API security**:
  - Reused Helmet (CSP), CORS allowlist, 100kb body limits, global error handler (now redacts Mongo URIs + Zod issues), request-ID middleware, Pino logging (authorization/cookie/password/token/MONGO URI redacted).
  - Added `src/middleware/rate-limit.middleware.ts`: `authRateLimiter` (10 req / 15 min, draft-8 headers).
  - NoSQL-injection posture: all inputs pass through Zod before reaching services; queries must be built from explicitly allowed fields (documented contract for Phase 07+ services).

- [x] **Task 07 — Tests** (`tests/health.test.ts`, 29 tests, DB-independent):
  - Validation: register/login schemas, book query coercion/defaults, strict unknown-param rejection.
  - Password: hash/compare round-trip, wrong password, min-length + 72-byte (incl. multibyte) policy, garbage hash.
  - JWT: sign/verify safe claims, malformed/tampered → `TOKEN_INVALID`, expired → `TOKEN_EXPIRED`.
  - Auth middleware: missing → `TOKEN_MISSING`, garbage → `TOKEN_INVALID`, valid → `req.user` attached, no internal leakage.
  - Preserved: health/readiness, 404, invalid JSON, safe 500, ZodError mapping, security headers, CORS, request IDs.
- [x] Verification: `typecheck` ✅, `lint` ✅, `format:check` ✅ (after `npm run format`), `build` ✅, `test` ✅ (29/29), `npm audit --omit=dev` ✅ (0 vulnerabilities)

Status: Completed.

## Database Protection (Permanent Safeguards)
- [x] Inspected all test/seed/startup scripts that write to the database
- [x] Identified root cause: `backend/tests/book.test.ts` inserted test books/categories into real `bookora_db` on every `npm test`
- [x] Split tests into `tests/unit` (DB-free, runs by default) and `tests/integration` (opt-in, separate test DB)
- [x] `npm run test` restricted to database-free unit tests via `--config jest.config.ts tests/unit`
- [x] Added `npm run test:integration` (opt-in) with `jest.integration.config.ts`
- [x] Added `tests/integration/setup.ts` fail-fast guard: refuses `bookora_db`, requires separate test DB, no fallback
- [x] Added permanent database protection rules to root `CLAUDE.md`
- [x] Verified: `typecheck` ✅, `lint` ✅, `build` ✅, unit tests run DB-free ✅

Status: Completed.

## Phase 19: Complete Checkout, Payment and Rental Order System
- [x] 19A — Inspect existing implementation across backend and frontend
- [x] 19B — Payment database model created with unique orderId, paymentReference, MOCK_CARD/CASH_ON_COLLECTION, PENDING/PAID/FAILED/REFUNDED status, and minor units
- [x] 19C — Backend authoritative rental pricing configuration (`pricing.config.ts`) preserving 14-day rental period and minor units
- [x] 19D — Checkout API (`POST /api/v1/orders/checkout`) with customer authentication, inventory validation, MongoDB transactions, atomic inventory deduction, payment creation, and cart clearing
- [x] 19E — Customer checkout page (`CheckoutPage.tsx`) with payment method selection, loading spinner, error handling, and navigation to success page
- [x] 19F — Order success page (`OrderSuccessPage.tsx`) connected to real order data displaying order ID, payment reference, payment method, status, books, and fee breakdown
- [x] 19G — Customer and admin integration with order visibility and payment tracking
- [x] 19H — Verified email integration and environment configuration
- [x] 19I — Testing and verification completed across backend and frontend

Status: Completed.