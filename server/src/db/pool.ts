import { Pool } from "pg";
import dotenv from "dotenv";
import { attachDatabasePool } from "@vercel/functions";

dotenv.config();

const connectionString =
  process.env.DATABASE_URL_POOLED ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  "postgresql://postgres@localhost:5432/placementhub";

const useSsl =
  process.env.DB_SSL === "true" ||
  connectionString.includes("sslmode=") ||
  connectionString.includes("neon.tech") ||
  connectionString.includes("rds.amazonaws.com");

export const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: process.env.VERCEL ? 10 : 20,
});

try {
  attachDatabasePool(pool);
} catch {
  // Safe no-op outside Vercel Fluid Compute runtime.
}

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});
