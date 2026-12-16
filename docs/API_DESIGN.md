# API Design

## Routes (`/api/v1`)
- `POST /auth/register`: Public
- `POST /auth/login`: Public
- `GET /auth/me`: Authenticated
- `GET /books`: Public (Pagination/Filter/Search)
- `GET /books/:id`: Public
- `POST /books/:id/upload`: Admin (GridFS)
- `GET /cart`: Authenticated/Guest
- `POST /cart`: Authenticated/Guest
- `POST /checkout`: Authenticated
- `GET /orders`: Authenticated
