# Progress

## Phase 14C — Super Admin initialization ✅

- Created `backend/scripts/init-admin.mjs` — one-time administrator initialization script
- Script obtains credentials from environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`)
- Hashes passwords using the existing bcrypt utility (`hashPassword`)
- Prevents duplicate administrator accounts (checks for existing SUPER_ADMIN before creating)
- Never hardcodes or logs passwords
- Added `"init-admin": "node --experimental-vm-modules backend/scripts/init-admin.mjs"` to `package.json`
- Updated `backend/.env.example` with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` variables

## Phase 14D — Admin authentication and authorization ✅

- Created `backend/src/middleware/admin-auth.middleware.ts` — admin JWT verification, role checking, and token rejection middleware
  - `adminAuth`: verifies JWT signature, expiration, algorithm and audience ("admin"), validates administrator account status
  - `adminRole`: verifies administrator has ADMIN or SUPER_ADMIN role
  - `superAdminOnly`: verifies administrator has SUPER_ADMIN role
  - `rejectCustomerTokens`: rejects customer tokens on admin endpoints
- Updated `backend/src/routes/auth.routes.ts` — added admin login and admin me endpoints
- Updated `backend/src/controllers/auth.controller.ts` — added `adminLogin` and `adminMe` methods
- Created `backend/src/routes/admin-auth.routes.ts` — admin authentication routes at `/api/v1/admin/auth/login` and `/api/v1/admin/auth/me`
- Updated `backend/src/routes/index.ts` — added `/api/v1/admin` prefix for admin routes

## Phase 14E — Dynamic Book model migration ✅

- Updated `backend/src/models/Book.ts` — added `categoryId` as reference to Category, preserved existing `category` enum field
- Updated `backend/src/services/book.service.ts` — supports dynamic category references (categoryId or category enum), categoryId-based filtering, inactive category/book filtering
- Updated `backend/src/config/swagger.ts` — added `categoryId` field to BookListItem schema
- Preserved backward compatibility: existing `category` enum field still works, `categoryId` takes precedence when both are provided

## Phase 14G — Admin book management APIs ✅

- Created `backend/src/routes/admin-book.routes.ts` — admin book APIs at `/api/v1/admin/books`
- Updated `backend/src/services/book.service.ts` — added admin functions:
  - `listAdminBooks` — list all books with full details
  - `getAdminBookById` — get book by ID
  - `createBook` — create new book with category reference
  - `updateBook` — update book details
  - `replaceBookCover` — replace book cover via multipart upload
  - `updateBookInventory` — update inventory quantities
  - `updateBookStatus` — activate/deactivate book
  - `deleteBook` — soft-delete (deactivate) instead of hard delete when rentals exist
- Added admin book routes to `backend/src/routes/index.ts`
- Updated Swagger documentation for all admin book endpoints

## Phase 14H — Dashboard statistics ✅

- Created `backend/src/routes/admin-dashboard.routes.ts` — dashboard stats at `/api/v1/admin/dashboard`
- Created `backend/src/services/dashboard.service.ts` — dashboard statistics service
  - Returns: total books, active books, total categories, active categories, total customers, total inventory copies, available inventory copies, total rental orders, recent rental orders
  - Filters out inactive categories and inactive books from counts
  - Recent orders populated with book title and user name
  - Prevents reporting books with outstanding rentals as available
- Updated `backend/src/config/swagger.ts` — added DashboardStats schema and API documentation
- Added dashboard route to `backend/src/routes/index.ts`

## Phase 14I — Testing and documentation 📋

- Will add automated tests covering all admin endpoints
- Will update Swagger documentation with all new endpoints
- Will update `.env.example` and `README.md`
- Will update `docs/PROGRESS.md` after each test run

## Completed source files

- `backend/scripts/init-admin.mjs` — Super Admin initialization
- `backend/src/middleware/admin-auth.middleware.ts` — admin auth middleware
- `backend/src/routes/admin-auth.routes.ts` — admin auth routes
- `backend/src/controllers/auth.controller.ts` — admin login/me controllers
- `backend/src/routes/admin-book.routes.ts` — admin book routes
- `backend/src/routes/admin-dashboard.routes.ts` — dashboard routes
- `backend/src/services/dashboard.service.ts` — dashboard stats service
- `backend/src/services/category.service.ts` — category service
- `backend/src/services/book.service.ts` — updated book service with dynamic categories
- `backend/src/models/Category.ts` — category model
- `backend/src/models/Book.ts` — updated book model with categoryId
- `backend/src/validators/category.validators.ts` — category Zod validators
- `backend/src/validators/request.validators.ts` — existing validators (extended)
- `backend/.env.example` — added admin/env vars
- `backend/package.json` — added init-admin script
- `backend/src/config/swagger.ts` — full Swagger documentation update

## Available API endpoints

### Customer endpoints (unchanged)
- `GET /api/v1/books` — List books with search, filtering, pagination
- `GET /api/v1/books/:id` — Get book by ID
- `POST /api/v1/auth/register` — Register customer
- `POST /api/v1/auth/login` — Customer login
- `GET /api/v1/auth/me` — Customer profile

### Admin authentication endpoints
- `POST /api/v1/admin/auth/login` — Admin login (rate limited, audience="admin")
- `GET /api/v1/admin/auth/me` — Get current admin profile (rejects customer tokens)

### Category endpoints
- `GET /api/v1/categories` — List active categories (public)
- `GET /api/v1/categories/:id` — Get category by ID
- `POST /api/v1/admin/categories` — Create category (admin)
- `PATCH /api/v1/admin/categories/:id` — Update category (admin)
- `PATCH /api/v1/admin/categories/:id/status` — Update category status (admin)
- `DELETE /api/v1/admin/categories/:id` — Delete category (admin)

### Admin book endpoints
- `GET /api/v1/admin/books` — List all admin books
- `GET /api/v1/admin/books/:id` — Get book by ID (admin)
- `POST /api/v1/admin/books` — Create book (admin, multipart/form-data)
- `PATCH /api/v1/admin/books/:id` — Update book (admin)
- `PUT /api/v1/admin/books/:id/cover` — Replace book cover (admin)
- `PATCH /api/v1/admin/books/:id/inventory` — Update inventory (admin)
- `PATCH /api/v1/admin/books/:id/status` — Update book status (admin)
- `DELETE /api/v1/admin/books/:id` — Delete/deactivate book (admin)

### Dashboard endpoint
- `GET /api/v1/admin/dashboard` — Get dashboard statistics (admin)

## Required environment variables (from .env.example)

- `NODE_ENV=development`
- `PORT=8000`
- `HOST=127.0.0.1`
- `API_PREFIX=/api/v1`
- `CORS_ORIGIN=http://localhost:5173`
- `LOG_LEVEL=info`
- `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority`
- `MONGODB_DB_NAME=bookora_db`
- `MONGODB_SERVER_SELECTION_TIMEOUT_MS=10000`
- `JWT_SECRET=<32+ char random secret, dev default provided>`
- `JWT_EXPIRES_IN=1h`
- `BCRYPT_SALT_ROUNDS=12`
- **Phase 14C**: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`

## Super Admin initialization command

```bash
cd backend && npm run init-admin
```

This will:
1. Check if SUPER_ADMIN already exists (skip if so)
2. Read `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` from environment
3. Hash password using bcrypt (existing utility)
4. Create SUPER_ADMIN account in MongoDB `admins` collection
5. Never hardcode or log passwords

## Database migration instructions

No automatic migrations are executed. To migrate existing book records:

1. Run `npm run init-admin` to create the SUPER_ADMIN account
2. Use the admin API `POST /api/v1/admin/books` to create books with `categoryId` references
3. Existing books with the old `category` enum field will automatically fall back to the enum value when `categoryId` is not set
4. Migration is idempotent — running it multiple times has no adverse effects
5. Books can be created with either `category` (enum) or `categoryId` (reference), or both

## Remaining issues

- Phase 14I: Add automated tests covering all new admin endpoints
- Phase 14I: Update README.md with full API documentation
- Phase 14I: Final typecheck, build, lint, and test runs
- Ensure all existing customer authentication and GridFS functionality still works
- Verify category slug uniqueness and case-insensitive duplicate prevention
- Verify inventory validation (availableCopies <= totalCopies)
- Verify book deletion restrictions (prevent when rental orders exist)
