import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { metric } from "@vercel/functions";
import authRoutes from "./routes/auth";
import collegeRoutes from "./routes/college";
import companyRoutes from "./routes/company";
import studentRoutes from "./routes/student";
import meetingsRoutes from "./routes/meetings";
import messengerRoutes from "./routes/messenger";
import feedbackRoutes from "./routes/feedback";
import notificationsRoutes from "./routes/notifications";
import { ensureDbReady } from "./db/init";

dotenv.config();

const ROUTE_GROUPS = new Set([
  "auth",
  "college",
  "company",
  "student",
  "meetings",
  "messenger",
  "feedback",
  "notifications",
]);

function getRouteGroup(pathname: string): string {
  const segment = pathname.replace(/^\/api\/?/, "").split("/")[0]?.toLowerCase() || "";
  return ROUTE_GROUPS.has(segment) ? segment : "other";
}

function getOutcomeTag(statusCode: number): string {
  if (statusCode >= 500) return "server_error";
  if (statusCode >= 400) return "client_error";
  return "success";
}

let dbReadyPromise: Promise<void> | null = null;

/**
 * Ensures database schema exists once per warm server instance.
 * Resets on rejection so transient cold-start connection errors retry cleanly.
 */
export function ensureDbInitialized(): Promise<void> {
  if (process.env.AUTO_SEED_DB === "false") {
    return Promise.resolve();
  }
  if (!dbReadyPromise) {
    dbReadyPromise = ensureDbReady().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (origin.endsWith(".vercel.app") || origin.endsWith(".amplifyapp.com")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/api", (req, res, next) => {
  if (req.path === "/health") {
    return next();
  }
  const startedAt = performance.now();
  const routeGroup = getRouteGroup(req.originalUrl || req.url);
  const method = req.method.toUpperCase();
  res.on("finish", () => {
    const outcome = getOutcomeTag(res.statusCode);
    metric("api.request", 1, { route_group: routeGroup, method, outcome });
    metric("api.duration_ms", Math.round(performance.now() - startedAt), {
      route_group: routeGroup,
      outcome,
    });
  });
  return next();
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "placement-hub-api",
    runtime: process.env.VERCEL ? "vercel-fluid" : "node",
    databaseConfigured: Boolean(
      process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL
    ),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", async (_req, _res, next) => {
  try {
    await ensureDbInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/college", collegeRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/meetings", meetingsRoutes);
app.use("/api/messenger", messengerRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/notifications", notificationsRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled Express error:", err);
  res.status(500).json({ error: err?.message || "Internal server error" });
});
