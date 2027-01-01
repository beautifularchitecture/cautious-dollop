import { mkdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import type { Db } from './db';

export const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

/** PostgreSQL inside this process. Pass no folder for a throwaway database. */
export async function openLocal(dir?: string): Promise<Db> {
  if (dir) mkdirSync(dir, { recursive: true });
  const pg = new PGlite({ dataDir: dir, extensions: { pg_trgm } });
  await pg.exec(SCHEMA);
  return { query: async <T>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params)).rows };
}
