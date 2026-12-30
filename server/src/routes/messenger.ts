import { Router, Response } from "express";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/messenger/conversations
router.get("/conversations", async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    if (req.user!.role === "student") {
      const sRes = await pool.query("SELECT id, college_id FROM students WHERE user_id = $1 LIMIT 1", [userId]);
      const student = sRes.rows[0];
      if (!student || !student.college_id) {
        const latestJoinReq = student
          ? await pool.query(
              `SELECT cjr.*, col.college_name, col.college_code
               FROM college_join_requests cjr
               JOIN colleges col ON col.id = cjr.college_id
               WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
               ORDER BY cjr.created_at DESC LIMIT 1`,
              [student.id]
            )
          : { rows: [] };
        return res.json({
          connected: false,
          latestJoinRequest: latestJoinReq.rows[0] || null,
          conversations: [],
        });
      }
    }

    const q = await pool.query(
      `SELECT c.id, c.title, c.is_group, c.group_type,
              cp.is_pinned, cp.is_muted, cp.is_blocked, cp.cleared_at,
              last_msg.content AS last_message,
              last_msg.message_type AS last_message_type,
              last_msg.created_at AS last_message_at,
              (
                SELECT COUNT(*)::int FROM messages um
                WHERE um.conversation_id = c.id
                  AND um.sender_user_id != $1
                  AND (cp.last_read_at IS NULL OR um.created_at > cp.last_read_at)
              ) AS unread_count,
              other_u.id AS peer_user_id,
              other_u.role AS peer_role,
              other_u.full_name AS peer_full_name,
              COALESCE(col.college_name, comp.company_name, stu.full_name, c.title) AS display_name,
              COALESCE(col.college_code, comp.short_code, '') AS badge_code,
              COALESCE(comp.industry, col.college_type, stu.department_code, 'Group') AS subtitle,
              COALESCE(comp.city, col.city, stu.city, '') AS location,
              COALESCE(col.programs_summary, stu.course_name, comp.business_type, '') AS extra_info
       FROM conversations c
       JOIN conversation_participants cp ON cp.conversation_id = c.id AND cp.user_id = $1
       LEFT JOIN LATERAL (
         SELECT m.content, m.message_type, m.created_at
         FROM messages m
         WHERE m.conversation_id = c.id
           AND (cp.cleared_at IS NULL OR m.created_at > cp.cleared_at)
         ORDER BY m.created_at DESC LIMIT 1
       ) last_msg ON true
       LEFT JOIN LATERAL (
         SELECT u.id, u.role, u.full_name
         FROM conversation_participants cp2
         JOIN users u ON u.id = cp2.user_id
         WHERE cp2.conversation_id = c.id AND cp2.user_id != $1
         LIMIT 1
       ) other_u ON NOT c.is_group
       LEFT JOIN colleges col ON col.user_id = other_u.id
       LEFT JOIN companies comp ON comp.user_id = other_u.id
       LEFT JOIN students stu ON stu.user_id = other_u.id
       ORDER BY cp.is_pinned DESC, COALESCE(last_msg.created_at, c.created_at) DESC`,
      [userId]
    );
    return res.json({ connected: true, conversations: q.rows });
  } catch (err) {
    console.error("Messenger conversations error:", err);
    return res.status(500).json({ error: "Failed to load conversations" });
  }
});

// GET /api/messenger/contacts
router.get("/contacts", async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    if (req.user!.role === "student") {
      const sRes = await pool.query("SELECT college_id FROM students WHERE user_id = $1 LIMIT 1", [userId]);
      const collegeId = sRes.rows[0]?.college_id;
      if (!collegeId) {
        return res.json({ connected: false, contacts: [] });
      }
      const q = await pool.query(
        `SELECT u.id AS user_id, u.role, u.full_name, u.email,
                COALESCE(col.college_name, comp.company_name) AS display_name,
                COALESCE(col.city, comp.city, '') AS subtitle
         FROM users u
         LEFT JOIN colleges col ON col.user_id = u.id
         LEFT JOIN companies comp ON comp.user_id = u.id
         WHERE u.id != $1
           AND (
             col.id = $2
             OR EXISTS (
               SELECT 1 FROM placement_requests pr
               WHERE pr.company_id = comp.id AND pr.college_id = $2 AND pr.status = 'Accepted'
             )
           )
         ORDER BY u.role, display_name`,
        [userId, collegeId]
      );
      return res.json({ connected: true, contacts: q.rows });
    }
    const q = await pool.query(
      `SELECT u.id AS user_id, u.role, u.full_name, u.email,
              COALESCE(col.college_name, comp.company_name, stu.full_name) AS display_name,
              COALESCE(col.city, comp.city, stu.department_code, '') AS subtitle
       FROM users u
       LEFT JOIN colleges col ON col.user_id = u.id
       LEFT JOIN companies comp ON comp.user_id = u.id
       LEFT JOIN students stu ON stu.user_id = u.id
       WHERE u.id != $1
       ORDER BY u.role, display_name`,
      [userId]
    );
    return res.json({ contacts: q.rows });
  } catch (err) {
    console.error("Messenger contacts error:", err);
    return res.status(500).json({ error: "Failed to load contacts" });
  }
});

// POST /api/messenger/conversations
router.post("/conversations", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const userId = req.user!.userId;
    const { participantUserIds, title, isGroup } = req.body as {
      participantUserIds: number[];
      title?: string;
      isGroup?: boolean;
    };
    const targets = Array.from(new Set([userId, ...(participantUserIds || [])]));
    if (targets.length < 2) return res.status(400).json({ error: "Select at least one recipient" });

    if (!isGroup && targets.length === 2) {
      const peerId = targets.find((id) => id !== userId)!;
      const existing = await client.query(
        `SELECT c.id FROM conversations c
         JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = $1
         JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = $2
         WHERE c.is_group = false LIMIT 1`,
        [userId, peerId]
      );
      if (existing.rows.length > 0) {
        return res.json({ conversationId: existing.rows[0].id });
      }
    }

    await client.query("BEGIN");
    const cRes = await client.query(
      `INSERT INTO conversations (title, is_group, group_type) VALUES ($1, $2, $3) RETURNING id`,
      [title || null, Boolean(isGroup), isGroup ? "custom_group" : "direct"]
    );
    const convId = cRes.rows[0].id;
    for (const uid of targets) {
      await client.query(
        `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2)`,
        [convId, uid]
      );
    }
    await client.query("COMMIT");
    return res.status(201).json({ conversationId: convId });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Create conversation error:", err);
    return res.status(500).json({ error: "Failed to create conversation" });
  } finally {
    client.release();
  }
});

// GET /api/messenger/conversations/:id/messages
router.get("/conversations/:id/messages", async (req: AuthedRequest, res: Response) => {
  try {
    const convId = Number(req.params.id);
    const userId = req.user!.userId;

    const cpRes = await pool.query(
      "SELECT * FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2",
      [convId, userId]
    );
    if (cpRes.rows.length === 0) return res.status(403).json({ error: "Not a participant in this conversation" });
    const clearedAt = cpRes.rows[0].cleared_at;

    await pool.query(
      "UPDATE conversation_participants SET last_read_at = NOW() WHERE conversation_id = $1 AND user_id = $2",
      [convId, userId]
    );

    const msgsRes = await pool.query(
      `SELECT m.*,
              u.role AS sender_role,
              COALESCE(col.college_name, comp.company_name, u.full_name) AS sender_display_name,
              CASE WHEN pr.id IS NOT NULL THEN jsonb_build_object(
                'id', pr.id,
                'companyId', pr.company_id,
                'collegeId', pr.college_id,
                'companyName', pr_comp.company_name,
                'jobTitle', pr.job_title,
                'jobType', pr.job_type,
                'jobDescription', pr.job_description,
                'numOpenings', pr.num_openings,
                'hiringMode', pr.hiring_mode,
                'packageCtc', pr.package_ctc,
                'eligibleBranches', pr.eligible_branches,
                'minCgpa', pr.min_cgpa,
                'tentativeHiringDates', pr.tentative_hiring_dates,
                'status', pr.status,
                'requestDate', pr.request_date
              ) ELSE NULL END AS placement_request,
              CASE WHEN cjr.id IS NOT NULL THEN jsonb_build_object(
                'id', cjr.id,
                'studentName', cjr.student_name,
                'enrollmentNo', cjr.enrollment_no,
                'departmentCode', cjr.department_code,
                'courseName', cjr.course_name,
                'admissionYear', cjr.admission_year,
                'semester', cjr.semester,
                'enteredCollegeQuery', cjr.entered_college_query,
                'cvAttached', cjr.cv_attached,
                'cvFileName', cjr.cv_file_name,
                'status', cjr.status
              ) ELSE NULL END AS join_request
       FROM messages m
       JOIN users u ON u.id = m.sender_user_id
       LEFT JOIN colleges col ON col.user_id = u.id
       LEFT JOIN companies comp ON comp.user_id = u.id
       LEFT JOIN placement_requests pr ON pr.id = m.related_placement_request_id
       LEFT JOIN companies pr_comp ON pr_comp.id = pr.company_id
       LEFT JOIN college_join_requests cjr ON cjr.id = m.related_join_request_id
       WHERE m.conversation_id = $1
         AND ($2::timestamptz IS NULL OR m.created_at > $2::timestamptz)
       ORDER BY m.created_at ASC, m.id ASC`,
      [convId, clearedAt || null]
    );

    return res.json({ messages: msgsRes.rows });
  } catch (err) {
    console.error("Get messages error:", err);
    return res.status(500).json({ error: "Failed to load messages" });
  }
});

// POST /api/messenger/conversations/:id/messages
router.post("/conversations/:id/messages", async (req: AuthedRequest, res: Response) => {
  try {
    const convId = Number(req.params.id);
    const userId = req.user!.userId;
    const { content, messageType, attachmentName, attachmentSize, attachmentUrl } = req.body;

    if (!content && !attachmentName) return res.status(400).json({ error: "Message content required" });

    const cpRes = await pool.query(
      "SELECT * FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2",
      [convId, userId]
    );
    if (cpRes.rows.length === 0) return res.status(403).json({ error: "Not a participant" });
    if (cpRes.rows[0].is_blocked) return res.status(403).json({ error: "Conversation is blocked" });

    const ins = await pool.query(
      `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, attachment_name, attachment_size, attachment_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        convId,
        userId,
        attachmentName ? "attachment" : messageType || "text",
        content || `Shared attachment: ${attachmentName}`,
        attachmentName || null,
        attachmentSize || null,
        attachmentUrl || null,
      ]
    );
    return res.status(201).json({ message: ins.rows[0] });
  } catch (err) {
    console.error("Send message error:", err);
    return res.status(500).json({ error: "Failed to send message" });
  }
});

// PATCH /api/messenger/conversations/:id/preferences
router.patch("/conversations/:id/preferences", async (req: AuthedRequest, res: Response) => {
  try {
    const convId = Number(req.params.id);
    const userId = req.user!.userId;
    const { isPinned, isMuted, isBlocked, clearChat } = req.body;
    const upd = await pool.query(
      `UPDATE conversation_participants SET
        is_pinned = COALESCE($3, is_pinned),
        is_muted = COALESCE($4, is_muted),
        is_blocked = COALESCE($5, is_blocked),
        cleared_at = CASE WHEN $6::boolean = true THEN NOW() ELSE cleared_at END
       WHERE conversation_id = $1 AND user_id = $2 RETURNING *`,
      [convId, userId, isPinned ?? null, isMuted ?? null, isBlocked ?? null, Boolean(clearChat)]
    );
    return res.json({ preferences: upd.rows[0] });
  } catch (err) {
    console.error("Update conv preferences error:", err);
    return res.status(500).json({ error: "Failed to update conversation preferences" });
  }
});

// POST /api/messenger/requests/:requestId/respond (Accept/Reject Placement Request right from Messenger!)
router.post("/requests/:requestId/respond", async (req: AuthedRequest, res: Response) => {
  try {
    if (req.user!.role !== "college") {
      return res.status(403).json({ error: "Only colleges can accept or reject placement requests" });
    }
    const requestId = Number(req.params.requestId);
    const { action, conversationId, rejectionReason } = req.body as {
      action: "Accept" | "Reject";
      conversationId?: number;
      rejectionReason?: string;
    };
    const status = action === "Accept" ? "Accepted" : "Rejected";
    const upd = await pool.query(
      `UPDATE placement_requests SET status = $1, rejection_reason = $2
       WHERE id = $3 AND college_id = $4 RETURNING *`,
      [status, action === "Reject" ? rejectionReason || "Declined via Messenger" : null, requestId, req.user!.collegeId]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Placement request not found" });

    if (conversationId) {
      await pool.query(
        `INSERT INTO messages (conversation_id, sender_user_id, message_type, content)
         VALUES ($1, $2, 'text', $3)`,
        [
          conversationId,
          req.user!.userId,
          `Placement Request for "${upd.rows[0].job_title}" has been ${status} by the College Placement Cell.`,
        ]
      );
    }

    return res.json({ placementRequest: upd.rows[0] });
  } catch (err) {
    console.error("Messenger placement request respond error:", err);
    return res.status(500).json({ error: "Failed to respond to request" });
  }
});

export default router;
