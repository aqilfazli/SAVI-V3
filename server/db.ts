import { drizzle } from "drizzle-orm/node-postgres";

// Lazily initialize pg Pool and drizzle db to support both ESM dev (top-level await allowed)
// and CJS builds where top-level await / dynamic import may be restricted.
let _pool: any = null;
let _db: any = null;

async function ensurePool() {
  if (_pool) return;

  let pgModule: any;
  // If `require` is available (likely in CJS build runtime), use it synchronously.
  if (typeof require !== "undefined") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    pgModule = require("pg");
  } else {
    // ESM runtime (dev): dynamic import
    pgModule = await import("pg");
  }

  const PoolCtor = pgModule.Pool ?? pgModule.default?.Pool ?? pgModule.default ?? pgModule;

  if (!process.env.DATABASE_URL) {
    // allow graceful fallback if DATABASE_URL not provided
    _pool = new PoolCtor({});
  } else {
    _pool = new PoolCtor({ connectionString: process.env.DATABASE_URL });
  }

  _db = drizzle(_pool as any);
}

export async function getPool() {
  await ensurePool();
  return _pool;
}

export async function getDb() {
  await ensurePool();
  return _db;
}

export async function query(text: string, params?: any[]) {
  await ensurePool();
  const client = await _pool.connect();
  try {
    const res = await client.query(text, params);
    return res;
  } finally {
    try {
      client.release();
    } catch (e) {
      // ignore
    }
  }
}

