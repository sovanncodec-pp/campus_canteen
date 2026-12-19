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

- **Database**: Configured for Cloud SQL for PostgreSQL via `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, and `SQL_PASSWORD` (schema updates use `SQL_ADMIN_USER` and `SQL_ADMIN_PASSWORD` in `src/db/drizzle.config.ts`).
- **Authentication**: Uses Google Sign-In via Firebase Authentication (`firebase-applet-config.json`), verified server-side via `firebase-admin`.
- **Payments**: Cash at handover is supported; KHQR online payment is not yet connected.
