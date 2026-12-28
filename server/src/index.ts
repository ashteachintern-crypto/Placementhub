import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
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

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Also allow Amplify preview/branch URLs if configured
      if (origin.endsWith(".amplifyapp.com")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "placement-hub-api", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/college", collegeRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/meetings", meetingsRoutes);
app.use("/api/messenger", messengerRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/notifications", notificationsRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled Express error:", err);
  res.status(500).json({ error: err?.message || "Internal server error" });
});

async function start() {
  try {
    if (process.env.AUTO_SEED_DB !== "false") {
      await ensureDbReady();
    }
    app.listen(PORT, () => {
      console.log(`Placement Hub Express API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start Placement Hub server:", err);
    process.exit(1);
  }
}

start();
