# Admin API Contract — Bookora Phase 01 (Auth & API Integration)

**Source of truth:** `backend/src/routes/index.ts`, `backend/src/routes/auth.routes.ts`,
`backend/src/routes/admin-auth.routes.ts`, `backend/src/routes/book.routes.ts`,
`backend/src/routes/category.routes.ts`, `backend/src/routes/admin-book.routes.ts`,
`backend/src/routes/admin-dashboard.routes.ts`, `backend/src/middleware/admin-auth.middleware.ts`,
`backend/src/controllers/auth.controller.ts`.

This document records **actual** implemented endpoints, safe example responses, role
permissions, required environment variables, and the exact Super Admin initialization
command. No actual secrets, passwords, or JWT tokens are included.

---

## Base URL

```
http://127.0.0.1:8000/api/v1
```

Prefix is configurable via `API_PREFIX` (default `/api/v1`). Server host/port via
`HOST`/`PORT` (default `127.0.0.1:8000`).

---

## Authentication model

Two independent JWT audiences keep customer and administrator auth strictly separate:

| Audience | Issued by | Validates against | Used on |
|---|---|---|---|
| (none / customer) | `loginCustomer` (auth.service) | `User` collection | customer endpoints (`/auth/me`, `/books`, ...) |
| `admin` | `AuthController.adminLogin` | `Admin` collection | admin endpoints (`/admin/*`) |

`adminAuth` middleware rejects any token whose `aud` is not `"admin"`, then loads the
`Admin` record and requires `isActive === true`. `rejectCustomerTokens` rejects any
request bearing a customer token (`aud === "customer"`) on admin endpoints. A customer
JWT therefore can never authorize an admin API.

Password hashing: bcrypt with `BCRYPT_SALT_ROUNDS` (10–15, default 12). Password policy
≥8 chars and ≤72 UTF-8 bytes. JWT: HS256 only, `JWT_EXPIRES_IN` (default `1h`), claims
are only `{ sub, email, aud? }` — never passwords/hashes.

Auth routes are rate-limited (`authRateLimiter`: 10 req / 15 min). CORS allowlist is
`CORS_ORIGIN` (default `http://localhost:5173`); the admin dev server runs on port 5174
(`admin/vite.config.ts`), so set `CORS_ORIGIN=http://localhost:5174` in development when
the admin UI calls these APIs from that port.

Role middleware:
- `adminRole` — allows `ADMIN` or `SUPER_ADMIN`.
- `superAdminOnly` — allows `SUPER_ADMIN` only. Applied to routes registered after it
  (currently none beyond registration; administrator CRUD is not yet implemented).

---

## Endpoints

### Health (public, no auth)

#### `GET /health`
Liveness check.

**Response (200):**
```json
{
  "success": true,
  "message": "API is healthy",
  "data": {
    "status": "ok",
    "environment": "development",
    "timestamp": "2026-12-16T00:00:00.000Z",
    "uptime": 123,
    "database": "connected"
  }
}
```

#### `GET /health/ready`
Readiness check (requires DB connected + pingable).

**Response (200):** same shape as `/health` with `database: "connected"`.
**Response (503):**
```json
{
  "success": false,
  "message": "Database is not ready",
  "error": { "code": "DATABASE_NOT_READY", "details": { "database": "disconnected" } }
}
```

---

### Customer authentication (public login; protected profile)

#### `POST /auth/register`
Register a new customer.

**Request body:**
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "securePassword123" }
```
Validation: name 1–100 chars, email (max 254), password ≥8 chars ≤72 bytes. Strict (no
extra fields).

**Response (201):**
```json
{
  "success": true,
  "message": "Customer registered successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "createdAt": "2026-12-16T00:00:00.000Z",
      "updatedAt": "2026-12-16T00:00:00.000Z"
    }
  }
}
```
**Errors:** 400 `VALIDATION_ERROR`, 409 `EMAIL_ALREADY_EXISTS`, 429 rate-limited.

#### `POST /auth/login`
Customer login. Issues a customer JWT (no `aud`).

**Request body:**
```json
{ "email": "jane@example.com", "password": "securePassword123" }
```

**Response (200):**
```json
{
  "success": true,
  "message": "Customer logged in successfully",
  "data": {
    "user": { "_id": "...", "name": "Jane Doe", "email": "jane@example.com", ... },
    "accessToken": "<customer JWT>"
  }
}
```
**Errors:** 401 `INVALID_CREDENTIALS`, 429 rate-limited.

#### `GET /auth/me`
Get authenticated customer profile. Requires a valid customer JWT (`requireAuth`).

**Response (200):**
```json
{
  "success": true,
  "message": "Customer profile retrieved successfully",
  "data": {
    "user": { "_id": "...", "name": "Jane Doe", "email": "jane@example.com", ... }
  }
}
```
**Errors:** 401 `TOKEN_MISSING`/`TOKEN_INVALID`/`TOKEN_EXPIRED`/`USER_NOT_FOUND`.

---

### Administrator authentication (public login; protected profile)

#### `POST /auth/admin/login`  *(canonical)*
Administrator login. Issues an admin JWT with `aud: "admin"`. Rate-limited.

**Request body:**
```json
{ "email": "admin@example.com", "password": "strongPassword123" }
```

**Response (200):**
```json
{
  "success": true,
  "message": "Admin logged in successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Super Administrator",
      "email": "admin@example.com",
      "role": "SUPER_ADMIN"
    },
    "accessToken": "<admin JWT, aud=admin>"
  }
}
```
**Errors:** 401 `INVALID_CREDENTIALS`, 429 rate-limited.

> A duplicate registration also exists at `POST /auth/admin/auth/login` (authRouter
> mounted under `/auth`). The canonical path is `/auth/admin/login`.

#### `GET /auth/admin/me`
Get authenticated admin profile. Requires a valid admin JWT (`rejectCustomerTokens` +
`adminAuth`). Rejects customer tokens.

**Response (200):**
```json
{
  "success": true,
  "message": "Admin profile retrieved successfully",
  "data": {
    "user": { "_id": "...", "name": "...", "email": "...", "role": "SUPER_ADMIN" }
  }
}
```
**Errors:** 401 `TOKEN_MISSING`/`TOKEN_AUDIENCE_INVALID`/`ADMIN_NOT_FOUND`/`ADMIN_INACTIVE`.

---

### Book catalog (public, no auth)

#### `GET /books`
List books with search, filtering, pagination.

**Query parameters:**
| param | type | default | notes |
|---|---|---|---|
| `search` | string | — | case-insensitive match on title/author/description, regex-escaped |
| `category` | string | — | category name or 24-hex categoryId |
| `format` | enum | — | `Hardcover\|Paperback\|E-Book` |
| `availability` | `all\|available` | `all` | `available` filters `availableCopies > 0` |
| `page` | int ≥1 | 1 | |
| `limit` | int 1–100 | 10 | |

**Response (200):**
```json
{
  "success": true,
  "message": "Books retrieved successfully",
  "data": {
    "books": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "category": "Fiction",
        "coverUrl": "/api/v1/books/.../cover",
        "formats": {
          "Hardcover": { "totalCopies": 5, "availableCopies": 3 }
        },
        "createdAt": "...",
        "updatedAt": "..."
      }
    ],
    "pagination": {
      "totalItems": 100,
      "totalPages": 10,
      "currentPage": 1,
      "limit": 10
    }
  }
}
```
**Errors:** 400 `VALIDATION_ERROR` (bad page/limit/unknown params — strict).

#### `GET /books/:id`
Book details. `id` must be a 24-hex ObjectId.

**Response (200):** `{ success, message, data: { ...BookDetail including description } }`
**Errors:** 400 `VALIDATION_ERROR`, 404 `BOOK_NOT_FOUND`.

#### `GET /books/:id/cover`
Stream book cover image from GridFS (`bookCovers` bucket).

**Response (200):** image body (`Content-Type: image/jpeg\|png\|webp`).
**Errors:** 400, 404 `BOOK_NOT_FOUND`/`COVER_NOT_FOUND`, 500.

---

### Categories (public read; admin write)

#### `GET /categories`
List active categories. Query: `active` (boolean, default true).

**Response (200):** `{ success, message, data: { categories: [{ _id, name, slug, description, isActive, sortOrder, createdAt, updatedAt }], total } }`

#### `GET /categories/:id`
Category by ID. **Response (200):** `{ success, message, data: { category } }`. 404 `CATEGORY_NOT_FOUND`.

#### `POST /categories` (admin only, `adminAuth`)
Create a category.

**Request body:**
```json
{ "name": "Fiction", "description": "Fiction books", "sortOrder": 1 }
```
**Response (201):** `{ success, message, data: { category } }`
**Errors:** 400 `VALIDATION_ERROR`/`CATEGORY_NAME_REQUIRED`, 401, 409
`CATEGORY_NAME_EXISTS`/`CATEGORY_SLUG_EXISTS`.

#### `GET /categories/admin/:id` (admin only)
#### `PATCH /categories/admin/:id` (admin only) — body: `{ name?, description?, sortOrder?, isActive? }`
#### `PATCH /categories/admin/:id/status` (admin only) — body: `{ isActive: boolean }`
#### `DELETE /categories/admin/:id` (admin only) — 400 if books reference it.

All return `{ success, message, data }`; errors 400/401/404/409.

---

### Administrator book management (admin only, `adminAuth`)

Mounted under `/admin/books`.

#### `GET /admin/books`
List all books (including inactive). Same query params as `GET /books`.

**Response (200):** `{ success, message, data: { books, pagination } }`

#### `GET /admin/books/:id`
Full book details. **Response (200):** `{ success, message, data: { book } }`.

#### `POST /admin/books` (multipart `cover` file + JSON body)
Create a book. Cover uploaded to GridFS `bookCovers`.

**Request body (JSON part):**
```json
{
  "title": "...",
  "author": "...",
  "description": "...",
  "category": "Fiction",
  "categoryId": "...",
  "formats": {
    "Hardcover": { "totalCopies": 5, "availableCopies": 3 }
  }
}
```
**Response (201):** `{ success, message, data: { book: { _id, title, author, category, categoryId, coverImageId, formats, createdAt, updatedAt } } }`

#### `PATCH /admin/books/:id` (admin only)
Update book fields (body: same shape as create, all optional).

#### `PUT /admin/books/:id/cover` (multipart `cover` file)
Replace book cover (GridFS). **Response (200):** `{ success, message, data: { book: { _id, coverImageId } } }`.

#### `PATCH /admin/books/:id/inventory` (admin only)
**Body:**
```json
{ "format": "Hardcover", "totalCopies": 10, "availableCopies": 7 }
```
`availableCopies` cannot exceed `totalCopies`.

#### `PATCH /admin/books/:id/status` (admin only)
**Body:** `{ "isActive": boolean }`. Cannot deactivate while rental orders reference the book.

#### `DELETE /admin/books/:id` (admin only)
Deletes if no rental orders reference it; otherwise deactivates (`isActive = false`)
and returns `deleted: false`. Cover removed from GridFS on hard delete.

---

### Administrator management (SUPER_ADMIN only)

Mounted under `/admin/administrators`. Requires `superAdminOnly` middleware.

#### `GET /admin/administrators`
List all administrators. Optional query `search` for name/email search.

**Response (200):**
```json
{
  "success": true,
  "message": "Administrators retrieved successfully",
  "data": {
    "administrators": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Super Administrator",
        "email": "admin@example.com",
        "role": "SUPER_ADMIN",
        "isActive": true,
        "lastLoginAt": null,
        "createdAt": "...",
        "updatedAt": "..."
      }
    ],
    "total": 1
  }
}
```

#### `POST /admin/administrators`
Create a new administrator.

**Request body:**
```json
{
  "name": "Admin User",
  "email": "admin2@example.com",
  "password": "securePassword123",
  "role": "ADMIN",
  "isActive": true
}
```
`role` defaults to `ADMIN`, `isActive` defaults to `true`.
**Response (201):** `{ success, message, data: { administrator: { _id, name, email, role, isActive, lastLoginAt, createdAt, updatedAt } } }`
**Errors:** 400 `VALIDATION_ERROR`, 409 `ADMIN_EMAIL_EXISTS`.

#### `PATCH /admin/administrators/:id`
Update an administrator (name, email, role, isActive, or password). Cannot self-deactivate or self-demote if the last active SUPER_ADMIN.

**Request body:**
```json
{ "name": "Admin User", "role": "ADMIN", "isActive": true }
```
**Response (200):** `{ success, message, data: { administrator } }`
**Errors:** 400 `INVALID_ADMIN_ID`/`LAST_SUPER_ADMIN_PROTECTION`, 404 `ADMIN_NOT_FOUND`, 409 `ADMIN_EMAIL_EXISTS`.

#### `DELETE /admin/administrators/:id`
Delete an administrator. Cannot delete your own account or the last active SUPER_ADMIN.

**Response (200):** `{ success, message, data: { deleted: true } }`
**Errors:** 400 `SELF_DELETE_PROHIBITED`/`LAST_SUPER_ADMIN_PROTECTION`, 404 `ADMIN_NOT_FOUND`.

---

### Administrator dashboard (admin role, `adminRole`)

#### `GET /admin/dashboard`
**Response (200):**
```json
{
  "success": true,
  "message": "Dashboard statistics retrieved successfully",
  "data": {
    "totalBooks": 10,
    "activeBooks": 9,
    "totalCategories": 4,
    "activeCategories": 4,
    "totalCustomers": 100,
    "totalInventoryCopies": 50,
    "availableInventoryCopies": 30,
    "totalRentalOrders": 25,
    "recentRentalOrders": [
      {
        "_id": "...",
        "bookId": "...",
        "title": "...",
        "userId": "...",
        "userName": "...",
        "format": "Hardcover",
        "rentalDate": "...",
        "dueDate": "...",
        "status": "active",
        "totalFee": 1500
      }
    ]
  }
}
```

---

## Role permission matrix

| Endpoint | Customer (no aud) | ADMIN | SUPER_ADMIN |
|---|---|---:|---:|
| `POST /auth/register` | ✅ | ❌ | ❌ |
| `POST /auth/login` | ✅ | ❌ | ❌ |
| `GET /auth/me` | ✅ (own) | ❌ | ❌ |
| `POST /auth/admin/login` | ❌ (rejected) | ✅ | ✅ |
| `GET /auth/admin/me` | ❌ (rejected) | ✅ | ✅ |
| `GET /books`, `/books/:id`, `/books/:id/cover` | ✅ | ✅ | ✅ |
| `GET /categories`, `/categories/:id` | ✅ | ✅ | ✅ |
| `POST /categories` | ❌ | ✅ | ✅ |
| `PATCH/DELETE /categories/admin/*` | ❌ | ✅ | ✅ |
| `GET/PATCH/PUT/DELETE /admin/books/*` | ❌ | ✅ | ✅ |
| `GET /admin/dashboard` | ❌ | ✅ | ✅ |
| `GET/PATCH/DELETE /admin/administrators/:id` | ❌ | ❌ | ✅ |
| `POST /admin/administrators` | ❌ | ❌ | ✅ |

---

## Required environment variables

| Variable | Required? | Default / notes |
|---|---|---|
| `NODE_ENV` | no | `development` |
| `PORT` | no | `8000` |
| `HOST` | no | `127.0.0.1` |
| `API_PREFIX` | no | `/api/v1` |
| `CORS_ORIGINS` | no | `http://localhost:5173,http://localhost:5174` |
| `MONGODB_URI` | **yes** | must start `mongodb://` or `mongodb+srv://` |
| `MONGODB_DB_NAME` | no | `bookora_db` |
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | no | `10000` |
| `JWT_SECRET` | **yes** (≥32 chars) | dev default provided; override in production |
| `JWT_EXPIRES_IN` | no | `1h` |
| `BCRYPT_SALT_ROUNDS` | no | `12` (range 10–15) |
| `ADMIN_EMAIL` | **for init-admin** | no default |
| `ADMIN_PASSWORD` | **for init-admin** | no default |
| `ADMIN_NAME` | no | `Super Administrator` |

Never commit real values. `backend/.env.example` holds safe placeholders only.

---

## Super Admin initialization

Bootstrap script: `backend/scripts/init-admin.mjs` (secure CLI bootstrap, no hardcoded
credentials, no public registration, does not overwrite an existing SUPER_ADMIN).

Run from `backend/`:

```
MONGODB_URI=<your MongoDB URI> \
ADMIN_EMAIL=admin@example.com \
ADMIN_PASSWORD=<strong-password> \
ADMIN_NAME="Super Administrator" \
node --experimental-vm-modules scripts/init-admin.mjs
```

**PowerShell command:**

```powershell
$env:MONGODB_URI="<your MongoDB URI>"
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="<strong-password>"
$env:ADMIN_NAME="Super Administrator"
node --experimental-vm-modules scripts/init-admin.mjs
```

The script:
1. Requires `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (exits 1 if missing).
2. Skips if a `SUPER_ADMIN` already exists (does not overwrite).
3. Hashes the password via the project's `hashPassword` (bcrypt).
4. Creates the `Admin` record with `role: "SUPER_ADMIN"`, `isActive: true`.
5. Disconnects and exits.

---

## Missing / not implemented

- Rental order placement, cart checkout, order return, and atomic inventory restoration
  are **not implemented**. Book deactivation is blocked while rental orders reference it,
  but no order/return flow exists yet (Phase 01 boundary — do not add unrelated checkout
  features).
- Customer order history and rental-return endpoints are not implemented.
- `CORS_ORIGINS` includes both customer (`5173`) and admin (`5174`) frontend ports.
  explicitly in development.
- Auth route duplication: `POST /auth/admin/login` (canonical, via `adminAuthRouter`)
  and `POST /auth/admin/auth/login` (via `authRouter`) both exist and both work after
  the middleware fix.