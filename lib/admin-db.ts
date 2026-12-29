// cinematic-web: database access for the admin page and the site's content (server only).
// Needs: npm i pg server-only && npm i -D @types/pg. Tables: templates/admin/admin.sql
import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const g = globalThis as unknown as { adminPool?: Pool };
function pool(): Pool {
  return (g.adminPool ??= new Pool({
    connectionString: process.env.ADMIN_DATABASE_URL,
    max: Number(process.env.ADMIN_DB_POOL_MAX ?? 3),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 10_000,
    ssl: process.env.DATABASE_SSL === "disable" ? false : {
      // Supabase and some others sign with their own certificate: put their public CA certificate in DATABASE_CA.
      ca: process.env.DATABASE_CA?.replaceAll("\\n", "\n") || undefined,
      rejectUnauthorized: process.env.DATABASE_SSL !== "no-verify",
    },
  }));
}

export async function query<T extends QueryResultRow>(sql: string, values: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(sql, values)).rows;
}

/** Several steps that count as one: all of them happen, or none. */
export async function together<T>(work: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    const result = await work(c);
    await c.query("commit");
    return result;
  } catch (err) {
    await c.query("rollback").catch(() => {});
    throw err;
  } finally {
    c.release();
  }
}
