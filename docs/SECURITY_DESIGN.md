# Security Architecture

- Hashing: `bcrypt` (12 rounds)
- Auth: `JWT` (1-hour expiry, HTTP-only cookie or secured header)
- Validation: `Zod` (input validation), `Helmet` (security headers)
- Rate Limiting: `express-rate-limit` (per user/IP)
- CORS: Restricted to frontend URL
- Injection: Mongoose `sanitize` patterns, parameterized queries
- Files: File type check (MIME/Magic), max upload size limit
