import { Router, Response } from "express";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("student"));

function computeCvCompletion(cvData: any): number {
  if (!cvData || typeof cvData !== "object") return 20;
  let score = 0;
  const p = cvData.personal || {};
  if (p.fullName && p.email && p.mobile) score += 20;
  if (Array.isArray(cvData.education) && cvData.education.length > 0) score += 20;
  if (Array.isArray(cvData.skills) && cvData.skills.length > 0) score += 15;
  if (Array.isArray(cvData.projects) && cvData.projects.length > 0) score += 15;
  if (Array.isArray(cvData.internships) && cvData.internships.length > 0) score += 10;
  if (Array.isArray(cvData.certifications) && cvData.certifications.length > 0) score += 10;
  if (Array.isArray(cvData.achievements) && cvData.achievements.length > 0) score += 10;
  return Math.min(100, Math.max(15, score));
}

// GET /api/student/profile
router.get("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    const q = await pool.query(
      `SELECT s.*, col.college_name, col.college_code, col.city AS college_city, col.state AS college_state
       FROM students s
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE s.id = $1`,
      [req.user!.studentId]
    );
    return res.json({ student: q.rows[0] || null });
  } catch (err) {
    console.error("Student profile get error:", err);
    return res.status(500).json({ error: "Failed to load student profile" });
  }
});

// PUT /api/student/profile
router.put("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    const { fullName, mobile, dob, gender, address, city, state, pincode, cgpa, tenthPercent, twelfthPercent, skills } =
      req.body;
    const upd = await pool.query(
      `UPDATE students SET
        full_name = COALESCE($2, full_name),
        mobile = COALESCE($3, mobile),
        dob = COALESCE($4, dob),
        gender = COALESCE($5, gender),
        address = COALESCE($6, address),
        city = COALESCE($7, city),
        state = COALESCE($8, state),
        pincode = COALESCE($9, pincode),
        cgpa = COALESCE($10, cgpa),
        tenth_percent = COALESCE($11, tenth_percent),
        twelfth_percent = COALESCE($12, twelfth_percent),
        skills = COALESCE($13, skills)
       WHERE id = $1 RETURNING *`,
      [
        req.user!.studentId,
        fullName,
        mobile,
        dob,
        gender,
        address,
        city,
        state,
        pincode,
        cgpa !== undefined ? Number(cgpa) : null,
        tenthPercent !== undefined ? Number(tenthPercent) : null,
        twelfthPercent !== undefined ? Number(twelfthPercent) : null,
        skills || null,
      ]
    );
    if (fullName) {
      await pool.query("UPDATE users SET full_name = $1 WHERE id = $2", [fullName, req.user!.userId]);
    }
    return res.json({ student: upd.rows[0] });
  } catch (err) {
    console.error("Student profile update error:", err);
    return res.status(500).json({ error: "Failed to update student profile" });
  }
});

let studentCvTemplateColPromise: Promise<void> | null = null;
async function ensureStudentCollegeCvTemplateColumn() {
  if (!studentCvTemplateColPromise) {
    studentCvTemplateColPromise = (async () => {
      await pool.query(`ALTER TABLE colleges ADD COLUMN IF NOT EXISTS institutional_cv_template JSONB`);
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_to_students BOOLEAN NOT NULL DEFAULT FALSE`);
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_audience VARCHAR(150) DEFAULT 'All Eligible Students'`);
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ`);
    })().catch((err) => {
      studentCvTemplateColPromise = null;
      throw err;
    });
  }
  return studentCvTemplateColPromise;
}

// GET /api/student/cv
router.get("/cv", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureStudentCollegeCvTemplateColumn();
    const q = await pool.query(
      `SELECT s.*, col.college_name, col.college_code, col.institutional_cv_sections, col.institutional_cv_template, col.required_student_fields
       FROM students s
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE s.id = $1`,
      [req.user!.studentId]
    );
    const s = q.rows[0];
    return res.json({
      student: s,
      cvData: s?.cv_data || {},
      cvCompletion: s?.cv_completion ?? 0,
      institutionalCvTemplate: s?.institutional_cv_template || null,
      institutionalCvSections: s?.institutional_cv_sections || [
        { id: "s1", key: "personal", title: "Personal Information", enabled: true },
        { id: "s2", key: "education", title: "Education", enabled: true },
        { id: "s3", key: "skills", title: "Skills", enabled: true },
        { id: "s4", key: "projects", title: "Projects", enabled: true },
        { id: "s5", key: "internship", title: "Internship", enabled: true },
        { id: "s6", key: "certifications", title: "Certifications", enabled: true },
        { id: "s7", key: "achievements", title: "Achievements", enabled: true },
        { id: "s8", key: "additional", title: "Additional Info", enabled: true },
      ],
    });
  } catch (err) {
    console.error("Student CV get error:", err);
    return res.status(500).json({ error: "Failed to load CV" });
  }
});

// PUT /api/student/cv
router.put("/cv", async (req: AuthedRequest, res: Response) => {
  try {
    const { cvData } = req.body;
    const completion = computeCvCompletion(cvData);
    const skillsArr = Array.isArray(cvData?.skills) ? cvData.skills : undefined;
    const upd = await pool.query(
      `UPDATE students
       SET cv_data = $2::jsonb,
           cv_completion = $3,
           skills = COALESCE($4, skills)
       WHERE id = $1 RETURNING *`,
      [req.user!.studentId, JSON.stringify(cvData || {}), completion, skillsArr || null]
    );
    return res.json({ student: upd.rows[0], cvData: upd.rows[0].cv_data, cvCompletion: completion });
  } catch (err) {
    console.error("Student CV update error:", err);
    return res.status(500).json({ error: "Failed to save CV" });
  }
});

// GET /api/student/colleges/lookup?q=... (Lookup by College Name OR generated College Code!)
router.get("/colleges/lookup", async (req: AuthedRequest, res: Response) => {
  try {
    const qStr = String(req.query.q || "").trim();
    const q = await pool.query(
      `SELECT c.id, c.college_name, c.college_code, c.college_type, c.city, c.state, c.programs_summary,
              c.required_student_fields, c.institutional_cv_sections,
              COALESCE(
                (SELECT json_agg(json_build_object('code', d.code, 'name', d.name, 'degree_program', d.degree_program) ORDER BY d.id)
                 FROM departments d WHERE d.college_id = c.id),
                '[]'::json
              ) AS departments
       FROM colleges c
       WHERE $1 = ''
          OR LOWER(c.college_code) = LOWER($1)
          OR LOWER(c.college_code) LIKE LOWER($2)
          OR LOWER(c.college_name) LIKE LOWER($2)
          OR LOWER(COALESCE(c.city, '')) LIKE LOWER($2)
       ORDER BY CASE WHEN LOWER(c.college_code) = LOWER($1) THEN 0 ELSE 1 END, c.college_name ASC
       LIMIT 50`,
      [qStr, `%${qStr}%`]
    );
    return res.json({ colleges: q.rows });
  } catch (err) {
    console.error("College lookup error:", err);
    return res.status(500).json({ error: "Failed to search colleges" });
  }
});

// POST /api/student/college-request (Request to Join College via Name OR Code + C.V also!)
router.post("/college-request", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const studentId = req.user!.studentId!;
    const {
      collegeQuery,
      collegeId,
      studentName,
      enrollmentNo,
      departmentCode,
      courseName,
      admissionYear,
      semester,
      customDetails,
      includeBuiltCv,
      cvFileName,
      cvFileDataUrl,
    } = req.body;

    if (!studentName || !enrollmentNo || !departmentCode || !courseName || !admissionYear || (!collegeId && !collegeQuery)) {
      return res.status(400).json({ error: "All required join fields and College Name / College Code are required" });
    }

    let colRes;
    if (collegeId) {
      colRes = await client.query("SELECT * FROM colleges WHERE id = $1", [Number(collegeId)]);
    } else {
      const cleanQ = String(collegeQuery).trim();
      colRes = await client.query(
        `SELECT * FROM colleges
         WHERE LOWER(college_code) = LOWER($1) OR LOWER(college_name) = LOWER($1)
            OR LOWER(college_name) LIKE LOWER($2)
         ORDER BY CASE WHEN LOWER(college_code) = LOWER($1) THEN 0 ELSE 1 END
         LIMIT 1`,
        [cleanQ, `%${cleanQ}%`]
      );
    }

    if (colRes.rows.length === 0) {
      return res.status(404).json({ error: "No college matched that Name or College Code." });
    }
    const college = colRes.rows[0];

    const sRes = await client.query("SELECT * FROM students WHERE id = $1", [studentId]);
    const studentRow = sRes.rows[0];

    await client.query("BEGIN");
    const cvSnapshot = includeBuiltCv !== false ? studentRow?.cv_data || {} : {};
    const existingPending = await client.query(
      `SELECT id FROM college_join_requests WHERE student_id = $1 AND college_id = $2 AND status = 'Pending' LIMIT 1`,
      [studentId, college.id]
    );
    let jrIns;
    if (existingPending.rows.length > 0) {
      jrIns = await client.query(
        `UPDATE college_join_requests
         SET entered_college_query = $2,
             student_name = $3,
             enrollment_no = $4,
             department_code = $5,
             course_name = $6,
             admission_year = $7,
             semester = $8,
             custom_details = $9::jsonb,
             cv_attached = $10,
             cv_snapshot = $11::jsonb,
             cv_file_url = $12,
             cv_file_name = $13,
             rejection_reason = NULL,
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [
          existingPending.rows[0].id,
          collegeQuery || college.college_code,
          studentName,
          enrollmentNo,
          departmentCode,
          String(courseName || "").trim(),
          Number(admissionYear),
          String(semester || ""),
          JSON.stringify(customDetails || {}),
          Boolean(includeBuiltCv !== false || cvFileName),
          JSON.stringify(cvSnapshot),
          cvFileDataUrl || null,
          cvFileName || (includeBuiltCv !== false ? `${studentName.replace(/\s+/g, "_")}_Institutional_CV.pdf` : null),
        ]
      );
    } else {
      jrIns = await client.query(
        `INSERT INTO college_join_requests (
          student_id, college_id, entered_college_query, student_name, enrollment_no,
          department_code, course_name, admission_year, semester, custom_details,
          cv_attached, cv_snapshot, cv_file_url, cv_file_name, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12::jsonb,$13,$14,'Pending') RETURNING *`,
        [
          studentId,
          college.id,
          collegeQuery || college.college_code,
          studentName,
          enrollmentNo,
          departmentCode,
          String(courseName || "").trim(),
          Number(admissionYear),
          String(semester || ""),
          JSON.stringify(customDetails || {}),
          Boolean(includeBuiltCv !== false || cvFileName),
          JSON.stringify(cvSnapshot),
          cvFileDataUrl || null,
          cvFileName || (includeBuiltCv !== false ? `${studentName.replace(/\s+/g, "_")}_Institutional_CV.pdf` : null),
        ]
      );
    }
    const joinReq = jrIns.rows[0];

    // Also notify college and post to Messenger so college can review & accept/reject!
    const convQ = await client.query(
      `SELECT c.id FROM conversations c
       JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = $1
       JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = $2
       WHERE c.is_group = false LIMIT 1`,
      [req.user!.userId, college.user_id]
    );
    let convId: number;
    if (convQ.rows.length > 0) {
      convId = convQ.rows[0].id;
    } else {
      const nc = await client.query("INSERT INTO conversations (is_group, group_type) VALUES (false, 'direct') RETURNING id");
      convId = nc.rows[0].id;
      await client.query(
        "INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)",
        [convId, req.user!.userId, college.user_id]
      );
    }

    await client.query(
      `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_join_request_id)
       VALUES ($1, $2, 'college_join_request', $3, $4)`,
      [
        convId,
        req.user!.userId,
        `Requested to join ${college.college_name} (Code: ${college.college_code}) with CV attached.`,
        joinReq.id,
      ]
    );

    await client.query(
      `INSERT INTO notifications (user_id, title, message, category, link_url)
       VALUES ($1, 'New Student Join Request', $2, 'student', '/college/students')`,
      [college.user_id, `${studentName} (${enrollmentNo}) requested to join via ${college.college_code}.`]
    );

    await client.query("COMMIT");
    return res.status(201).json({ joinRequest: joinReq, matchedCollege: college });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("College join request error:", err);
    return res.status(500).json({ error: "Failed to submit join request" });
  } finally {
    client.release();
  }
});

// GET /api/student/college-dashboard
router.get("/college-dashboard", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureStudentCollegeCvTemplateColumn();
    const studentId = req.user!.studentId!;
    const sRes = await pool.query(
      `SELECT s.*, col.college_name, col.college_code, col.city AS college_city, col.state AS college_state
       FROM students s
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE s.id = $1`,
      [studentId]
    );
    const student = sRes.rows[0];
    const joinRequestsRes = await pool.query(
      `SELECT cjr.*, col.college_name, col.college_code
       FROM college_join_requests cjr
       JOIN colleges col ON col.id = cjr.college_id
       WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
       ORDER BY cjr.created_at DESC LIMIT 20`,
      [studentId]
    );

    if (!student || !student.college_id) {
      return res.json({
        connected: false,
        student,
        latestJoinRequest: joinRequestsRes.rows[0] || null,
        joinRequests: joinRequestsRes.rows,
      });
    }

    const oppRes = await pool.query(
      `SELECT pr.*, comp.company_name, comp.short_code, comp.industry,
              EXISTS(SELECT 1 FROM applications a WHERE a.placement_request_id = pr.id AND a.student_id = $2) AS already_applied
       FROM placement_requests pr
       JOIN companies comp ON comp.id = pr.company_id
       WHERE pr.college_id = $1 AND pr.status = 'Accepted' AND pr.published_to_students = true
       ORDER BY pr.request_date DESC, pr.id DESC`,
      [student.college_id, studentId]
    );

    const appsRes = await pool.query(
      `SELECT a.*, comp.company_name, comp.short_code, pr.package_ctc
       FROM applications a
       JOIN companies comp ON comp.id = a.company_id
       JOIN placement_requests pr ON pr.id = a.placement_request_id
       WHERE a.student_id = $1
       ORDER BY a.updated_at DESC, a.id DESC`,
      [studentId]
    );

    const schedRes = await pool.query(
      `SELECT i.*, comp.company_name, comp.short_code
       FROM interviews i
       JOIN companies comp ON comp.id = i.company_id
       WHERE i.college_id = $1 AND i.published_to_students = true
         AND (i.student_id IS NULL OR i.student_id = $2)
       ORDER BY i.scheduled_date ASC`,
      [student.college_id, studentId]
    );

    return res.json({
      connected: true,
      student,
      latestJoinRequest: joinRequestsRes.rows[0] || null,
      joinRequests: joinRequestsRes.rows,
      kpis: {
        activeOffers: oppRes.rows.length,
        applied: appsRes.rows.length,
        shortlisted: appsRes.rows.filter((a) => a.status === "Shortlisted").length,
        upcomingInterviews: schedRes.rows.length,
      },
      opportunities: oppRes.rows,
      applications: appsRes.rows,
      publishedSchedules: schedRes.rows,
    });
  } catch (err) {
    console.error("Student college dashboard error:", err);
    return res.status(500).json({ error: "Failed to load college dashboard" });
  }
});

// GET /api/student/jobs
router.get("/jobs", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureStudentCollegeCvTemplateColumn();
    const studentId = req.user!.studentId!;
    const sRes = await pool.query("SELECT * FROM students WHERE id = $1", [studentId]);
    const student = sRes.rows[0];
    if (!student || !student.college_id) {
      const latestJoinReq = await pool.query(
        `SELECT cjr.*, col.college_name, col.college_code
         FROM college_join_requests cjr
         JOIN colleges col ON col.id = cjr.college_id
         WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
         ORDER BY cjr.created_at DESC LIMIT 1`,
        [studentId]
      );
      return res.json({ connected: false, latestJoinRequest: latestJoinReq.rows[0] || null, jobs: [] });
    }
    const q = await pool.query(
      `SELECT pr.*, comp.company_name, comp.short_code, comp.industry, comp.city,
              a.id AS application_id, a.status AS application_status
       FROM placement_requests pr
       JOIN companies comp ON comp.id = pr.company_id
       LEFT JOIN applications a ON a.placement_request_id = pr.id AND a.student_id = $2
       WHERE pr.college_id = $1 AND pr.status = 'Accepted' AND pr.published_to_students = true
       ORDER BY pr.request_date DESC, pr.id DESC`,
      [student.college_id, studentId]
    );
    return res.json({ connected: true, jobs: q.rows, student });
  } catch (err) {
    console.error("Student jobs error:", err);
    return res.status(500).json({ error: "Failed to load job portal" });
  }
});

// POST /api/student/jobs/:requestId/apply
router.post("/jobs/:requestId/apply", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureStudentCollegeCvTemplateColumn();
    const studentId = req.user!.studentId!;
    const requestId = Number(req.params.requestId);
    const prRes = await pool.query(
      "SELECT * FROM placement_requests WHERE id = $1 AND status = 'Accepted' AND published_to_students = true",
      [requestId]
    );
    if (prRes.rows.length === 0) return res.status(404).json({ error: "Job opportunity not found" });
    const pr = prRes.rows[0];

    const ins = await pool.query(
      `INSERT INTO applications (placement_request_id, student_id, company_id, college_id, role_applied, status, offer_package)
       VALUES ($1,$2,$3,$4,$5,'Applied',$6)
       ON CONFLICT (placement_request_id, student_id) DO NOTHING
       RETURNING *`,
      [pr.id, studentId, pr.company_id, pr.college_id, pr.job_title, pr.package_ctc]
    );
    return res.status(201).json({ application: ins.rows[0] || { alreadyApplied: true } });
  } catch (err) {
    console.error("Student apply error:", err);
    return res.status(500).json({ error: "Failed to apply to job" });
  }
});

// GET /api/student/applications
router.get("/applications", async (req: AuthedRequest, res: Response) => {
  try {
    const studentId = req.user!.studentId!;
    const sRes = await pool.query("SELECT college_id FROM students WHERE id = $1", [studentId]);
    const collegeId = sRes.rows[0]?.college_id || null;

    if (!collegeId) {
      const latestJoinReq = await pool.query(
        `SELECT cjr.*, col.college_name, col.college_code
         FROM college_join_requests cjr
         JOIN colleges col ON col.id = cjr.college_id
         WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
         ORDER BY cjr.created_at DESC LIMIT 1`,
        [studentId]
      );
      return res.json({
        connected: false,
        latestJoinRequest: latestJoinReq.rows[0] || null,
        applications: [],
        publishedSchedules: [],
      });
    }

    const appsRes = await pool.query(
      `SELECT a.*, comp.company_name, comp.short_code, pr.package_ctc, pr.hiring_mode, pr.selection_rounds
       FROM applications a
       JOIN companies comp ON comp.id = a.company_id
       JOIN placement_requests pr ON pr.id = a.placement_request_id
       WHERE a.student_id = $1
       ORDER BY a.applied_on DESC, a.id DESC`,
      [studentId]
    );

    const schedulesRes = await pool.query(
      `SELECT i.*, comp.company_name, comp.short_code
       FROM interviews i
       JOIN companies comp ON comp.id = i.company_id
       WHERE i.college_id = $1 AND i.published_to_students = true
         AND (i.student_id IS NULL OR i.student_id = $2)
       ORDER BY i.scheduled_date ASC`,
      [collegeId, studentId]
    );

    return res.json({
      connected: true,
      applications: appsRes.rows,
      publishedSchedules: schedulesRes.rows,
    });
  } catch (err) {
    console.error("Student applications error:", err);
    return res.status(500).json({ error: "Failed to load student applications" });
  }
});

// GET /api/student/feedback
router.get("/feedback", async (req: AuthedRequest, res: Response) => {
  try {
    const studentId = req.user!.studentId!;
    const stuRes = await pool.query("SELECT college_id FROM students WHERE id = $1", [studentId]);
    const collegeId = stuRes.rows[0]?.college_id || null;

    if (!collegeId) {
      const latestJoinReq = await pool.query(
        `SELECT cjr.*, col.college_name, col.college_code
         FROM college_join_requests cjr
         JOIN colleges col ON col.id = cjr.college_id
         WHERE cjr.student_id = $1 AND cjr.status != 'Accepted'
         ORDER BY cjr.created_at DESC LIMIT 1`,
        [studentId]
      );
      return res.json({
        connected: false,
        latestJoinRequest: latestJoinReq.rows[0] || null,
        pending: [],
        submitted: [],
        receivedFeedback: [],
      });
    }

    const q = await pool.query(
      `SELECT ff.*, fr.id AS response_id, fr.answers AS submitted_answers,
              fr.overall_experience, fr.difficulty_rating, fr.submitted_at
       FROM feedback_assignments fa
       JOIN feedback_forms ff ON ff.id = fa.form_id
       LEFT JOIN feedback_responses fr ON fr.form_id = ff.id AND fr.student_id = fa.student_id
       WHERE fa.student_id = $1 AND ff.status = 'Published'
       ORDER BY ff.created_at DESC`,
      [studentId]
    );

    const directQ = await pool.query(
      `SELECT df.*,
              comp.company_name AS sender_company_name,
              col.college_name AS sender_college_name
       FROM direct_feedbacks df
       LEFT JOIN companies comp ON comp.id = df.sender_company_id
       LEFT JOIN colleges col ON col.id = df.sender_college_id
       WHERE df.target_student_id = $1
          OR (df.target_scope = 'both' AND df.target_college_id = $2 AND df.target_student_id IS NULL)
       ORDER BY df.created_at DESC`,
      [studentId, collegeId]
    );

    return res.json({
      connected: true,
      pending: q.rows.filter((r) => !r.response_id),
      submitted: q.rows.filter((r) => Boolean(r.response_id)),
      receivedFeedback: directQ.rows,
    });
  } catch (err) {
    console.error("Student feedback get error:", err);
    return res.status(500).json({ error: "Failed to load feedback forms" });
  }
});

// POST /api/student/feedback/:formId/submit
router.post("/feedback/:formId/submit", async (req: AuthedRequest, res: Response) => {
  try {
    const studentId = req.user!.studentId!;
    const formId = Number(req.params.formId);
    const { answers } = req.body as { answers: Record<string, any> };

    const overallExp = answers?.q1 || Object.values(answers || {}).find((v) => typeof v === "string") || "Good";
    const diffRating = Number(answers?.q3 || 3);

    const ins = await pool.query(
      `INSERT INTO feedback_responses (form_id, student_id, responder_type, answers, overall_experience, difficulty_rating)
       VALUES ($1, $2, 'student', $3::jsonb, $4, $5)
       ON CONFLICT (form_id, student_id) WHERE student_id IS NOT NULL
       DO UPDATE SET answers = $3::jsonb, overall_experience = $4, difficulty_rating = $5, submitted_at = NOW()
       RETURNING *`,
      [formId, studentId, JSON.stringify(answers || {}), String(overallExp), Number.isNaN(diffRating) ? 3 : diffRating]
    );
    return res.status(201).json({ response: ins.rows[0] });
  } catch (err) {
    console.error("Student feedback submit error:", err);
    return res.status(500).json({ error: "Failed to submit feedback" });
  }
});

// PUT /api/student/settings
router.put("/settings", async (req: AuthedRequest, res: Response) => {
  try {
    const { notificationSettings } = req.body;
    const upd = await pool.query(
      "UPDATE students SET notification_settings = $2::jsonb WHERE id = $1 RETURNING notification_settings",
      [req.user!.studentId, JSON.stringify(notificationSettings || {})]
    );
    return res.json(upd.rows[0]);
  } catch (err) {
    console.error("Student settings error:", err);
    return res.status(500).json({ error: "Failed to update settings" });
  }
});

export default router;
