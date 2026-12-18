// cinematic-web: PostgreSQL access for the leads route (server only). Needs: npm i pg server-only && npm i -D @types/pg
// Table: templates/sql/postgres-leads.sql. One pool per server process, reused across requests and hot reloads.
import "server-only";
import { Pool } from "pg";

const g = globalThis as unknown as { leadsPool?: Pool };

function pool(): Pool {
  if (!g.leadsPool) {
    g.leadsPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.LEADS_DB_POOL_MAX ?? 3), // small: serverless/containers scale out instead
      idleTimeoutMillis: 30_000,
      // Managed databases need TLS; set DATABASE_SSL=disable only for a local database.
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: process.env.DATABASE_SSL !== "no-verify" },
    });
  }
  return g.leadsPool;
}

export async function countRecent(ipHash: string, minutes: number): Promise<number> {
  const { rows } = await pool().query<{ n: string }>(
    "SELECT COUNT(*) AS n FROM leads WHERE ip_hash = $1 AND created_at > now() - make_interval(mins => $2)",
    [ipHash, minutes],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function insertLead(l: { name: string; email: string; message: string; ipHash: string }): Promise<void> {
  await pool().query("INSERT INTO leads (name, email, message, ip_hash) VALUES ($1, $2, $3, $4)", [l.name, l.email, l.message, l.ipHash]);
}
