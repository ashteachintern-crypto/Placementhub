import { Router, Response } from "express";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();

let meetingHandRaiseColPromise: Promise<void> | null = null;
async function ensureMeetingHandRaiseColumn() {
  if (!meetingHandRaiseColPromise) {
    meetingHandRaiseColPromise = (async () => {
      await pool.query(`ALTER TABLE meeting_attendance ADD COLUMN IF NOT EXISTS hand_raised BOOLEAN NOT NULL DEFAULT FALSE`);
    })().catch((err) => {
      meetingHandRaiseColPromise = null;
      throw err;
    });
  }
  return meetingHandRaiseColPromise;
}

// GET /api/meetings
router.get("/", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { role, collegeId, companyId, studentId, userId } = req.user!;

    if (role === "college") {
      const mRes = await pool.query(
        `SELECT m.* FROM meetings m
         WHERE m.organizer_college_id = $1
            OR EXISTS (
              SELECT 1 FROM jsonb_array_elements(m.target_colleges) tc
              WHERE (tc->>'collegeId')::int = $1
            )
         ORDER BY m.meeting_date DESC, m.id DESC`,
        [collegeId]
      );
      const rows = mRes.rows;
      const counts = {
        total: rows.length,
        invitations: rows.filter((r) => r.college_status === "Invitation").length,
        scheduled: rows.filter((r) => r.college_status === "Scheduled" || r.college_status === "Published").length,
        completed: rows.filter((r) => r.college_status === "Completed").length,
        cancelled: rows.filter((r) => r.college_status === "Cancelled").length,
      };
      const cSettings = await pool.query("SELECT meeting_settings FROM colleges WHERE id = $1", [collegeId]);
      return res.json({
        meetings: rows,
        counts,
        settings: cSettings.rows[0]?.meeting_settings || {},
      });
    }

    if (role === "company") {
      const mRes = await pool.query(
        `SELECT m.* FROM meetings m
         WHERE m.organizer_company_id = $1
         ORDER BY m.meeting_date DESC, m.id DESC`,
        [companyId]
      );
      const rows = mRes.rows;
      const counts = {
        total: rows.length,
        upcoming: rows.filter((r) => r.company_status === "Upcoming").length,
        completed: rows.filter((r) => r.company_status === "Completed").length,
        cancelled: rows.filter((r) => r.company_status === "Cancelled").length,
      };
      const compSettings = await pool.query("SELECT meeting_settings FROM companies WHERE id = $1", [companyId]);
      return res.json({
        meetings: rows,
        counts,
        settings: compSettings.rows[0]?.meeting_settings || {},
      });
    }

    // Student role: only sees meetings published to students for their connected college (and matching dept or All Departments)
    const sRes = await pool.query("SELECT college_id, department_code FROM students WHERE id = $1", [studentId]);
    const student = sRes.rows[0];
    if (!student || !student.college_id) {
      const latestJoinReq = student
        ? await pool.query(
            `SELECT cjr.*, col.college_name, col.college_code
             FROM college_join_requests cjr
             JOIN colleges col ON col.id = cjr.college_id
             WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
             ORDER BY cjr.created_at DESC LIMIT 1`,
            [studentId]
          )
        : { rows: [] };
      return res.json({
        meetings: [],
        counts: { total: 0, upcoming: 0, attended: 0, missed: 0 },
        connectedCollege: false,
        latestJoinRequest: latestJoinReq.rows[0] || null,
      });
    }

    const mRes = await pool.query(
      `SELECT m.*,
              COALESCE(ma.status, CASE WHEN m.company_status = 'Completed' OR m.college_status = 'Completed' THEN 'Missed' ELSE 'Upcoming' END) AS student_status
       FROM meetings m
       LEFT JOIN meeting_attendance ma ON ma.meeting_id = m.id AND ma.user_id = $1
       WHERE m.published_to_students = true
         AND m.college_status != 'Cancelled'
         AND m.company_status != 'Cancelled'
         AND (
           m.organizer_college_id = $2
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(m.target_colleges) tc
             WHERE (tc->>'collegeId')::int = $2
           )
         )
         AND (
           'All Departments' = ANY(m.target_departments)
           OR $3 = ANY(m.target_departments)
           OR m.audience_label ILIKE '%All%'
         )
       ORDER BY m.meeting_date DESC, m.id DESC`,
      [userId, student.college_id, student.department_code || "CSE"]
    );

    const rows = mRes.rows.map((r) => {
      let effectiveStatus = r.student_status;
      if (effectiveStatus === "Invited") effectiveStatus = "Upcoming";
      return { ...r, student_status: effectiveStatus };
    });

    const counts = {
      total: rows.length,
      upcoming: rows.filter((r) => r.student_status === "Upcoming").length,
      attended: rows.filter((r) => r.student_status === "Attended").length,
      missed: rows.filter((r) => r.student_status === "Missed").length,
    };

    return res.json({ meetings: rows, counts, connectedCollege: true });
  } catch (err) {
    console.error("Get meetings error:", err);
    return res.status(500).json({ error: "Failed to load meetings" });
  }
});

// GET /api/meetings/:id
router.get("/:id", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await ensureMeetingHandRaiseColumn();
    const meetingId = Number(req.params.id);
    const mRes = await pool.query("SELECT * FROM meetings WHERE id = $1", [meetingId]);
    if (mRes.rows.length === 0) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    const attendees = await pool.query(
      `SELECT ma.*, u.full_name, u.role, u.email
       FROM meeting_attendance ma
       JOIN users u ON u.id = ma.user_id
       WHERE ma.meeting_id = $1
       ORDER BY ma.joined_at DESC NULLS LAST`,
      [meetingId]
    );
    return res.json({ meeting: mRes.rows[0], attendees: attendees.rows });
  } catch (err) {
    console.error("Get meeting detail error:", err);
    return res.status(500).json({ error: "Failed to load meeting" });
  }
});

// POST /api/meetings (College & Company ONLY — Students cannot host)
router.post("/", requireAuth, requireRole("college", "company"), async (req: AuthedRequest, res: Response) => {
  try {
    const { role, collegeId, companyId } = req.user!;
    const {
      title,
      description,
      meetingType,
      meetingDate,
      startTime,
      endTime,
      targetColleges,
      targetDepartments,
      publishToStudents,
      participantCount,
    } = req.body;

    if (!title || !meetingDate || !startTime || !endTime) {
      return res.status(400).json({ error: "Title, date, start time and end time are required" });
    }

    let organizerName = "";
    let resolvedColleges: Array<{ collegeId: number; collegeName: string }> = targetColleges || [];
    const depts: string[] =
      targetDepartments && targetDepartments.length > 0 ? targetDepartments : ["All Departments"];
    const audienceLabel = depts.join(", ");

    if (role === "college") {
      const c = await pool.query("SELECT college_name FROM colleges WHERE id = $1", [collegeId]);
      organizerName = c.rows[0]?.college_name || "Our College";
      if (resolvedColleges.length === 0) {
        resolvedColleges = [{ collegeId: collegeId!, collegeName: organizerName }];
      }
    } else {
      const comp = await pool.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
      organizerName = comp.rows[0]?.company_name || "Company";
      if (resolvedColleges.length === 0) {
        // Default to accepted colleges if none explicitly chosen
        const acc = await pool.query(
          `SELECT DISTINCT col.id AS "collegeId", col.college_name AS "collegeName"
           FROM placement_requests pr
           JOIN colleges col ON col.id = pr.college_id
           WHERE pr.company_id = $1 AND pr.status = 'Accepted'`,
          [companyId]
        );
        resolvedColleges = acc.rows;
      }
    }

    const collegeStatus =
      role === "college"
        ? publishToStudents
          ? "Published"
          : "Scheduled"
        : "Invitation";
    const published = role === "college" ? Boolean(publishToStudents) : false;
    const roomCode = `room-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const ins = await pool.query(
      `INSERT INTO meetings (
        title, description, organizer_role, organizer_college_id, organizer_company_id,
        organizer_name, meeting_type, meeting_date, start_time, end_time,
        target_colleges, target_departments, participant_count, audience_label,
        college_status, company_status, published_to_students, room_code
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,'Upcoming',$16,$17)
      RETURNING *`,
      [
        title,
        description || "",
        role,
        role === "college" ? collegeId : null,
        role === "company" ? companyId : null,
        organizerName,
        meetingType || "PPT",
        meetingDate,
        startTime,
        endTime,
        JSON.stringify(resolvedColleges),
        depts,
        Number(participantCount) || 120,
        audienceLabel,
        collegeStatus,
        published,
        roomCode,
      ]
    );

    const meeting = ins.rows[0];

    // Notify target colleges when company creates meeting, or students if college published
    if (role === "company") {
      for (const tc of resolvedColleges) {
        const cUser = await pool.query("SELECT user_id FROM colleges WHERE id = $1", [tc.collegeId]);
        if (cUser.rows[0]) {
          await pool.query(
            `INSERT INTO notifications (user_id, title, message, category, link_url)
             VALUES ($1, 'New Meeting Invitation', $2, 'meeting', '/college/meetings')`,
            [cUser.rows[0].user_id, `${organizerName} invited your college to "${title}".`]
          );
        }
      }
    } else if (published && collegeId) {
      const stuUsers = await pool.query("SELECT user_id FROM students WHERE college_id = $1", [collegeId]);
      for (const su of stuUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'New Meeting Scheduled', $2, 'meeting', '/student/meetings')`,
          [su.user_id, `${organizerName} published "${title}" (${meetingDate} ${startTime}).`]
        );
      }
    }

    return res.status(201).json({ meeting });
  } catch (err) {
    console.error("Create meeting error:", err);
    return res.status(500).json({ error: "Failed to create meeting" });
  }
});

// POST /api/meetings/:id/publish (College publishes or unpublishes a meeting for students)
router.post("/:id/publish", requireAuth, requireRole("college"), async (req: AuthedRequest, res: Response) => {
  try {
    const meetingId = Number(req.params.id);
    const { departments, published } = req.body as { departments?: string[]; published?: boolean };
    const { collegeId } = req.user!;
    const nextPublished = published !== false;

    const depts = departments && departments.length > 0 ? departments : undefined;
    const upd = await pool.query(
      nextPublished
        ? `UPDATE meetings
           SET published_to_students = true,
               college_status = CASE WHEN college_status = 'Invitation' THEN 'Scheduled' ELSE 'Published' END,
               target_departments = COALESCE($2, target_departments),
               audience_label = COALESCE($3, audience_label)
           WHERE id = $1 RETURNING *`
        : `UPDATE meetings
           SET published_to_students = false,
               college_status = CASE WHEN organizer_role = 'company' THEN 'Invitation' ELSE 'Scheduled' END
           WHERE id = $1 RETURNING *`,
      nextPublished ? [meetingId, depts || null, depts ? depts.join(", ") : null] : [meetingId]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Meeting not found" });

    const m = upd.rows[0];
    if (nextPublished) {
      const stuUsers = await pool.query("SELECT user_id FROM students WHERE college_id = $1", [collegeId]);
      for (const su of stuUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'Meeting Published', $2, 'meeting', '/student/meetings')`,
          [su.user_id, `"${m.title}" hosted by ${m.organizer_name} is now open for students.`]
        );
      }
    }

    return res.json({ meeting: m });
  } catch (err) {
    console.error("Publish meeting error:", err);
    return res.status(500).json({ error: "Failed to update meeting publish status" });
  }
});

// PATCH /api/meetings/:id (Edit, Complete, Cancel)
router.patch("/:id", requireAuth, requireRole("college", "company"), async (req: AuthedRequest, res: Response) => {
  try {
    const meetingId = Number(req.params.id);
    const { title, meetingDate, startTime, endTime, status } = req.body;

    let collegeStatus: string | undefined;
    let companyStatus: string | undefined;
    if (status === "Cancelled") {
      collegeStatus = "Cancelled";
      companyStatus = "Cancelled";
    } else if (status === "Completed") {
      collegeStatus = "Completed";
      companyStatus = "Completed";
    }

    const upd = await pool.query(
      `UPDATE meetings
       SET title = COALESCE($2, title),
           meeting_date = COALESCE($3, meeting_date),
           start_time = COALESCE($4, start_time),
           end_time = COALESCE($5, end_time),
           college_status = COALESCE($6, college_status),
           company_status = COALESCE($7, company_status)
       WHERE id = $1 RETURNING *`,
      [meetingId, title || null, meetingDate || null, startTime || null, endTime || null, collegeStatus || null, companyStatus || null]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Meeting not found" });
    return res.json({ meeting: upd.rows[0] });
  } catch (err) {
    console.error("Update meeting error:", err);
    return res.status(500).json({ error: "Failed to update meeting" });
  }
});

// POST /api/meetings/:id/join (Records live join & attendance)
router.post("/:id/join", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await ensureMeetingHandRaiseColumn();
    const meetingId = Number(req.params.id);
    const { userId, studentId } = req.user!;
    await pool.query(
      `INSERT INTO meeting_attendance (meeting_id, user_id, student_id, status, joined_at)
       VALUES ($1, $2, $3, 'Attended', NOW())
       ON CONFLICT (meeting_id, user_id)
       DO UPDATE SET status = 'Attended', joined_at = COALESCE(meeting_attendance.joined_at, NOW())`,
      [meetingId, userId, studentId || null]
    );
    const mRes = await pool.query("SELECT * FROM meetings WHERE id = $1", [meetingId]);
    return res.json({ joined: true, meeting: mRes.rows[0] });
  } catch (err) {
    console.error("Join meeting error:", err);
    return res.status(500).json({ error: "Failed to join meeting" });
  }
});

// POST /api/meetings/:id/hand-raise
router.post("/:id/hand-raise", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await ensureMeetingHandRaiseColumn();
    const meetingId = Number(req.params.id);
    const { userId, studentId } = req.user!;
    const handRaised = Boolean(req.body?.handRaised);
    await pool.query(
      `INSERT INTO meeting_attendance (meeting_id, user_id, student_id, status, hand_raised, joined_at)
       VALUES ($1, $2, $3, 'Attended', $4, NOW())
       ON CONFLICT (meeting_id, user_id)
       DO UPDATE SET hand_raised = $4, status = 'Attended', joined_at = COALESCE(meeting_attendance.joined_at, NOW())`,
      [meetingId, userId, studentId || null, handRaised]
    );
    return res.json({ handRaised });
  } catch (err) {
    console.error("Hand raise error:", err);
    return res.status(500).json({ error: "Failed to update hand raise status" });
  }
});

// PUT /api/meetings/settings
router.put("/settings/update", requireAuth, requireRole("college", "company"), async (req: AuthedRequest, res: Response) => {
  try {
    const { role, collegeId, companyId } = req.user!;
    const settings = req.body;
    if (role === "college") {
      await pool.query("UPDATE colleges SET meeting_settings = $1::jsonb WHERE id = $2", [
        JSON.stringify(settings),
        collegeId,
      ]);
    } else {
      await pool.query("UPDATE companies SET meeting_settings = $1::jsonb WHERE id = $2", [
        JSON.stringify(settings),
        companyId,
      ]);
    }
    return res.json({ saved: true, settings });
  } catch (err) {
    console.error("Meeting settings error:", err);
    return res.status(500).json({ error: "Failed to save meeting settings" });
  }
});

export default router;
