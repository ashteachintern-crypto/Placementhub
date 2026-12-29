import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const connectionString =
  process.env.DATABASE_URL || "postgresql://postgres@localhost:5432/placementhub";

const useSsl =
  process.env.DB_SSL === "true" ||
  connectionString.includes("sslmode=") ||
  connectionString.includes("neon.tech") ||
  connectionString.includes("rds.amazonaws.com");

export const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});
