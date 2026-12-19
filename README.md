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
- **Hierarchical Admin Portal (`/admin`)**: Sign in with an authorized Google administrator account to manage the collapsible page hierarchy tree (`content_nodes`: Page → Section → Field/Item in English & Khmer), categories, menu items, pickup/delivery locations, order statuses, and campus user role verification. Optional extra admin emails can be configured via `ADMIN_EMAILS` (comma-separated).
- **Authentication**: Uses Google Sign-In via Firebase Authentication (`firebase-applet-config.json`), verified server-side via `firebase-admin`.
- **Payments**: Cash at handover is supported; KHQR online payment is not yet connected.
