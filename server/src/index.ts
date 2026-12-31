import { app, ensureDbInitialized } from "./app";

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await ensureDbInitialized();
    app.listen(PORT, () => {
      console.log(`Placement Hub Express API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start Placement Hub server:", err);
    process.exit(1);
  }
}

start();
