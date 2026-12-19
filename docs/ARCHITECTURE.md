# Campus Canteen Architecture

## Stack

- **Frontend (`frontend/`)**: React 19 + Vite + Tailwind CSS v4
- **Backend (`backend/`)**: Node.js + Express.js + Firebase Admin ID token verification
- **Database (`src/db/` & `db/`)**: Cloud SQL for PostgreSQL managed with Drizzle ORM (`drizzle-orm/pg-core`)

## Folder Layout

```text
.
├── frontend/
│   ├── public/          # Static assets (hero.webp, favicon.svg)
│   └── src/
│       ├── assets/      # Bundled frontend assets
│       ├── components/  # Reusable UI components (Icon, Artwork, Modal, ProductCard)
│       ├── hooks/       # Data & auth state hooks (useCanteen)
│       ├── layouts/     # Page shell (MainLayout)
│       ├── pages/       # Route views (HomePage)
│       ├── services/    # API client & Firebase Auth client
│       ├── styles/      # Global Tailwind CSS theme
│       ├── types/       # Shared frontend DTOs & UI constants
│       ├── App.tsx
│       └── main.tsx
├── backend/
│   └── src/
│       ├── config/      # Firebase Admin setup
│       ├── controllers/ # Express request handlers
│       ├── middleware/  # Auth verification & error handling
│       ├── models/      # Domain DTOs
│       ├── routes/      # Express routers (/api/store, /api/session)
│       ├── services/    # Drizzle query services
│       └── server.ts    # mountBackendApi / createBackendApp
├── src/db/              # Drizzle ORM schema, config, pool, and schema push target
├── db/                  # SQL reference schema, migrations notes, and seed data
├── .github/workflows/   # CI checks (lint + build)
├── docs/                # Project documentation
├── server.ts            # Root server entrypoint (Express + Vite middleware / static dist)
└── vite.config.ts       # Root Vite build config outputting frontend/dist
```

## API Endpoints

- `GET /api/health` — Service health check
- `GET /api/store` — Public catalog (categories, products, campus points, storefront copy)
- `GET /api/session` — Authenticated user profile, cart, favorites, and order history
- `POST /api/session/cart` — Set cart item quantity (0–20)
- `POST /api/session/favorite` — Toggle favorite menu item
- `PATCH /api/session/profile` — Update display name and campus ID
- `POST /api/session/checkout` — Idempotent cash-at-handover order placement

## Authentication

Users sign in with Google via Firebase Authentication (`signInWithPopup`). The client fetches a short-lived ID token on demand and sends it as `Authorization: Bearer <idToken>`. Protected backend routes verify the token with `firebase-admin` and sync users into PostgreSQL via an atomic upsert on `users.uid`.
