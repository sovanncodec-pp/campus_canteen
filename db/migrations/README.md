# Database Migrations

Schema changes are authored in `src/db/schema.ts` using Drizzle ORM (`drizzle-orm/pg-core`) and pushed via:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
```

SQL snapshots and reference definitions live in `../schema/001_init.sql`, and starter data lives in `../seeds/seed.sql`.
