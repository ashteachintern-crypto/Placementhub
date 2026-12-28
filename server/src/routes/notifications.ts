import { Router, Response } from "express";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const q = await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`,
      [req.user!.userId]
    );
    const unreadCount = q.rows.filter((n) => !n.is_read).length;
    return res.json({ notifications: q.rows, unreadCount });
  } catch (err) {
    console.error("Notifications error:", err);
    return res.status(500).json({ error: "Failed to load notifications" });
  }
});

router.post("/mark-read", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { id } = req.body as { id?: number };
    if (id) {
      await pool.query("UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2", [
        id,
        req.user!.userId,
      ]);
    } else {
      await pool.query("UPDATE notifications SET is_read = true WHERE user_id = $1", [req.user!.userId]);
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("Mark read error:", err);
    return res.status(500).json({ error: "Failed to update notifications" });
  }
});

export default router;
