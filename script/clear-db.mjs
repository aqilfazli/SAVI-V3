#!/usr/bin/env node
import "dotenv/config";
import pkg from "pg";
const { Pool } = pkg;

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set. Aborting.");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

async function main() {
  const client = await pool.connect();
  try {
    console.log("Truncating application tables (this will DELETE ALL DATA)...");
    await client.query("BEGIN");

    // List of tables used by the app. TRUNCATE with CASCADE to drop FK dependencies.
    const sql = `TRUNCATE TABLE
      order_items,
      cart_items,
      activity_logs,
      maintenance_tasks,
      robot_owner,
      forum_comments,
      forum_threads,
      sensor_data,
      robots,
      orders,
      products,
      users
      RESTART IDENTITY CASCADE;`;

    await client.query(sql);
    await client.query("COMMIT");
    console.log("Done — all listed tables truncated and IDs restarted.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to clear database:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
