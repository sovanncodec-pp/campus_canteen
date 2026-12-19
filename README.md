# Campus Canteen

Bilingual (English / Khmer) campus food ordering platform restructured into a scalable **React (Vite)** + **Node.js (Express)** + **PostgreSQL (Drizzle ORM)** architecture.

## Structure

- `frontend/` — React + Vite UI (`components/`, `pages/`, `layouts/`, `services/`, `hooks/`, `styles/`, `types/`, `public/`)
- `backend/` — Express API (`config/`, `controllers/`, `routes/`, `services/`, `middleware/`, `models/`)
- `src/db/` — Drizzle ORM PostgreSQL schema, connection pool, and `drizzle.config.ts`
- `db/` — Reference SQL schema (`schema/`), migration docs (`migrations/`), and seed data (`seeds/`)
- `.github/workflows/` — Continuous integration workflow
- `docs/` — Architecture and API documentation

## Commands

```bash
npm install
npm run dev     # Starts Express + Vite middleware on http://0.0.0.0:3000
npm run lint    # Runs TypeScript type checking
npm run build   # Builds frontend bundle into frontend/dist
npm start       # Serves API + built frontend on http://0.0.0.0:3000
```

## Notes

- **Database**: Configured for Cloud SQL for PostgreSQL or external PostgreSQL (such as Neon on Render) via `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, and `SQL_PASSWORD` (TLS is enabled automatically for remote hosts). For a fresh Neon database, run `db/neon_complete_setup.sql` once in Neon's SQL Editor.
- **Hierarchical Admin Portal (`/admin`)**: Sign in with an authorized administrator account (`sovanncodec@gmail.com` or any email in `ADMIN_EMAILS`) to manage the collapsible page hierarchy tree (`content_nodes`: Page → Section → Field/Item in English & Khmer), categories, menu items, pickup/delivery locations, order statuses, and campus user role verification.
- **Authentication**: Native PostgreSQL accounts (`users.password_hash` with `scrypt` hashing + per-user salt) and server-signed HMAC-SHA256 Bearer tokens (`/api/auth/signup`, `/api/auth/signin`, `/api/auth/signout`). Works directly on both Cloud SQL and Neon with zero Firebase dependency. Optional `SESSION_SECRET` env var recommended on production hosts.
- **Payments**: Cash at handover is supported; KHQR online payment is not yet connected.
