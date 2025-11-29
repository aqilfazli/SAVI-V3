// Use require to load 'pg' for CommonJS build output. This avoids top-level await
// which esbuild rejects when outputting CJS.
/* eslint-disable @typescript-eslint/no-var-requires */
declare const require: any;
const pgModule = require("pg");
const Pool: any = pgModule.Pool ?? pgModule.default?.Pool ?? pgModule.default ?? pgModule;
import { drizzle } from "drizzle-orm/node-postgres";

if (!process.env.DATABASE_URL) {
  // don't throw here; consumers will choose MemStorage if no DATABASE_URL
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// drizzle db instance (may be used elsewhere)
export const db = drizzle(pool as any);

export async function query(text: string, params?: any[]) {
  const client = await pool.connect();
  try {
    const res = await client.query(text, params);
    return res;
  } finally {
    client.release();
  }
}
