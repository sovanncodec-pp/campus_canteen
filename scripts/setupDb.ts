import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool } from '../src/db/index.ts';

const dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const sqlPath = path.resolve(dirname, '../db/neon_complete_setup.sql');
  const sql = await readFile(sqlPath, 'utf8');
  const pool = createPool();
  try {
    await pool.query(sql);
    console.log('Database schema and starter hierarchy applied successfully.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Database setup failed:', error);
  process.exit(1);
});
