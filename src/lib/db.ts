import { Pool } from "pg";
import type { SavedScenarioRecord, WorkloadInput } from "./types";
import { estimateWorkload } from "./engine";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add a free Neon or Supabase Postgres connection string to your environment variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __cloudwisePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseSchemaReady: boolean | undefined;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new DatabaseNotConfiguredError();
  }
  if (!global.__cloudwisePgPool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");
    global.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return global.__cloudwisePgPool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  if (global.__cloudwiseSchemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cloudwise_scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      workload JSONB NOT NULL,
      estimate JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  global.__cloudwiseSchemaReady = true;
}

function mapRow(row: {
  id: string;
  name: string;
  workload: WorkloadInput;
  created_at: Date | string;
}): SavedScenarioRecord {
  // Always recompute estimate from current config so viva parameter changes take effect live.
  const estimate = estimateWorkload(row.workload);
  return {
    id: row.id,
    name: row.name,
    workload: row.workload,
    estimate,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function createScenario(
  id: string,
  name: string,
  workload: WorkloadInput
): Promise<SavedScenarioRecord> {
  const pool = getPool();
  await ensureSchema(pool);
  const estimate = estimateWorkload(workload);
  const result = await pool.query(
    `INSERT INTO cloudwise_scenarios (id, name, workload, estimate)
     VALUES ($1, $2, $3::jsonb, $4::jsonb)
     RETURNING id, name, workload, created_at`,
    [id, name, JSON.stringify({ ...workload, name }), JSON.stringify(estimate)]
  );
  return mapRow(result.rows[0]);
}

export async function listScenarios(): Promise<SavedScenarioRecord[]> {
  const pool = getPool();
  await ensureSchema(pool);
  const result = await pool.query(
    `SELECT id, name, workload, created_at
     FROM cloudwise_scenarios
     ORDER BY created_at DESC
     LIMIT 100`
  );
  return result.rows.map(mapRow);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const pool = getPool();
  await ensureSchema(pool);
  const result = await pool.query(
    `SELECT id, name, workload, created_at
     FROM cloudwise_scenarios
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  if (result.rows.length === 0) return null;
  return mapRow(result.rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const pool = getPool();
  await ensureSchema(pool);
  const result = await pool.query(
    `DELETE FROM cloudwise_scenarios WHERE id = $1`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
