// One-shot DB migration runner (bundled to dist/migrate.js in Docker build,
// executed by entrypoint.sh at container boot — and now also called from
// server/index.ts on every startup, so the Node runtime on Render applies
// pending migrations even when the Docker entrypoint never runs).
import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Applies any pending drizzle migrations. Safe to call on every boot:
// drizzle tracks applied migrations in __drizzle_migrations and skips them.
// Returns true when migrations ran (or there was nothing pending), false
// when skipped because DATABASE_URL is not set. Throws on failure —
// callers that must stay up (server startup) should catch and log.
export async function runMigrations(): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("[migrate] DATABASE_URL not set — skipping");
    return false;
  }
  const pool = mysql.createPool({
    uri: url,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    connectionLimit: 2,
  });
  try {
    const db = drizzle(pool);
    // Diagnostics: which database is this connection actually pointing at?
    // (Settles "wrong DATABASE_URL vs table already exists" without any
    // dashboard access — the name shows up in the Render logs on next boot.)
    try {
      const [rows]: any = await pool.query("SELECT DATABASE() AS db");
      console.log("[migrate] database:", rows?.[0]?.db ?? "(none)");
    } catch (e: any) {
      console.log("[migrate] could not read database name:", e?.message);
    }
    // drizzle/ is copied next to dist/ in the runtime image
    const migrationsFolder = path.resolve(__dirname, "..", "drizzle");
    console.log("[migrate] running from", migrationsFolder);
    try {
      await migrate(db, { migrationsFolder });
    } catch (e: any) {
      // Log the root cause plainly — the raw DrizzleQueryError dump buries
      // it (e.g. "Table 'projects' already exists").
      console.error(
        "[migrate] failed:",
        e?.message ?? e,
        "| cause:",
        e?.cause?.message ?? e?.cause ?? "(none)"
      );
      throw e;
    }
    console.log("[migrate] done");
    return true;
  } finally {
    await pool.end();
  }
}

// CLI mode: `node dist/migrate.js` (Docker entrypoint). Importing this
// module from the server must NOT run migrations by itself — note the
// bundle check: when esbuild inlines this file into dist/index.js,
// import.meta.url IS dist/index.js, so match on the entry filename.
const invokedAsScript =
  process.argv[1] && path.basename(process.argv[1]) === "migrate.js";
if (invokedAsScript) {
  runMigrations().catch((e) => {
    console.error("[migrate] failed:", e);
    process.exit(1);
  });
}
