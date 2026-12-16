# Library & Book Rental Management System

A MERN stack application for managing library books and rental orders.

## Status: Frontend Initialized (Phase 02 Complete)

### Features
- [ ] User Authentication
- [ ] Book Catalog & Search
- [ ] Rental Cart & Checkout
- [ ] GridFS Book Covers
- [ ] Rental Confirmation Emails

## Frontend Stack (Phase 02)
- React 19.3.1 + Vite 8.4.3 + TypeScript 5.8.3
- React Router 7.18.7
- Tailwind CSS 4.3.5 (Vite plugin)
- Axios 1.22.0
- Lucide React 1.92.0 (icons)
- Oxlint 1.98.0 (linting)
- Prettier 3.10.3 (formatting)

## Frontend Setup
```bash
cd frontend
npm install
npm run dev          # Start development server (http://localhost:5173)
npm run build        # Production build
npm run typecheck    # TypeScript strict check
npm run lint         # Oxlint
npm run format:check # Prettier
```

## Available Routes
| Route | Description |
|-------|-------------|
| `/` | Book Catalog (search, filters, pagination scaffold) |
| `/books/:id` | Book Details |
| `/login` | Login Form |
| `/register` | Register Form |
| `/cart` | Rental Cart (empty state) |
| `/checkout` | Checkout (placeholder) |
| `/orders/:id/success` | Order Confirmation (pending backend) |
| `*` | 404 Not Found |

## Environment
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_NAME=Library & Book Rental
```

## Documentation
- `docs/REQUIREMENTS.md` — Assessment requirement mapping
- `docs/ARCHITECTURE.md` — Architecture overview
- `docs/DATABASE_DESIGN.md` — Database schema design
- `docs/API_DESIGN.md` — API endpoint design
- `docs/SECURITY_DESIGN.md` — Security architecture
- `docs/DEVELOPMENT_PLAN.md` — Phase breakdown
- `docs/PROGRESS.md` — Progress tracking
