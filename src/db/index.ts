// src/db/index.ts

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { runEnsure } from "./ensure";

// NEWDB_DATABASE_URL = the new Neon database (connected with the NEWDB prefix); falls back to the original variable.
const databaseUrl = process.env.NEWDB_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

// Make sure the tables match schema.ts before the first query of this server instance.
if (!(pool as any).__ensureWrapped) {
  const rawQuery = pool.query.bind(pool) as (...a: any[]) => Promise<any>;
  const rawConnect = pool.connect.bind(pool) as () => Promise<any>;
  let ready: Promise<void> | null = null;
  const gate = () => {
    if (!ready) {
      ready = runEnsure(rawConnect).catch((e) => {
        console.error("[db] schema check failed:", e instanceof Error ? e.message : e);
        ready = null;
      });
    }
    return ready;
  };
  (pool as any).query = async (...a: any[]) => {
    await gate();
    return rawQuery(...a);
  };
  (pool as any).connect = async (...a: any[]) => {
    await gate();
    return (rawConnect as any)(...a);
  };
  (pool as any).__ensureWrapped = true;
}

export const db = drizzle(pool, { schema });
