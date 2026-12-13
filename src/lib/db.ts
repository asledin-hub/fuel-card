import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../drizzle/schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  pool?: Pool;
  db?: Db;
};

function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local (never commit secrets).");
  }
  const pool = globalForDb.pool ?? new Pool({ connectionString: url });
  if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;
  const instance = drizzle(pool, { schema });
  if (process.env.NODE_ENV !== "production") globalForDb.db = instance;
  return instance;
}

export const db: Db = globalForDb.db ?? new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const real = globalForDb.db ?? createDb();
    const value = Reflect.get(real as object, prop, receiver);
    return typeof value === "function" ? (value as Function).bind(real) : value;
  },
});

export { schema };
