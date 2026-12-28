import { Router, Response } from "express";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("college"));

// GET /api/feedback/forms
router.get("/forms", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const q = await pool.query(
      `SELECT ff.*,
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id) AS assigned_count,
              (SELECT COUNT(*)::int FROM feedback_responses fr WHERE fr.form_id = ff.id) AS submitted_count
       FROM feedback_forms ff
       WHERE ff.college_id = $1
       ORDER BY ff.created_at DESC`,
      [collegeId]
    );

    const forms = q.rows.map((f) => ({
      ...f,
      responseRate:
        f.assigned_count > 0 ? Number(((f.submitted_count / f.assigned_count) * 100).toFixed(1)) : 0,
    }));

    const totalAssigned = forms.reduce((acc, f) => acc + f.assigned_count, 0);
    const totalSubmitted = forms.reduce((acc, f) => acc + f.submitted_count, 0);

    return res.json({
      forms,
      kpis: {
        totalForms: forms.length,
        totalAssigned,
        totalSubmitted,
        overallResponseRate: totalAssigned > 0 ? Number(((totalSubmitted / totalAssigned) * 100).toFixed(1)) : 0,
      },
    });
  } catch (err) {
    console.error("Feedback forms list error:", err);
    return res.status(500).json({ error: "Failed to load feedback forms" });
  }
});

// GET /api/feedback/forms/:id/eligible-students
router.get("/forms/:id/eligible-students", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const formId = Number(req.params.id);
    const q = await pool.query(
      `SELECT s.id, s.full_name, s.enrollment_no, s.department_code, s.email, s.passing_year,
              COALESCE(comp.company_name, 'General Placement') AS company_name,
              COALESCE(a.role_applied, 'Placement Process') AS role_title,
              CASE WHEN a.status IN ('Interview Scheduled', 'Hired', 'Shortlisted') THEN 'Attended' ELSE 'Eligible' END AS interview_status,
              EXISTS(SELECT 1 FROM feedback_assignments fa WHERE fa.form_id = $2 AND fa.student_id = s.id) AS is_assigned
       FROM students s
       LEFT JOIN LATERAL (
         SELECT a.company_id, a.role_applied, a.status
         FROM applications a
         WHERE a.student_id = s.id
         ORDER BY a.updated_at DESC LIMIT 1
       ) a ON true
       LEFT JOIN companies comp ON comp.id = a.company_id
       WHERE s.college_id = $1
       ORDER BY s.full_name ASC`,
      [collegeId, formId]
    );
    return res.json({ students: q.rows });
  } catch (err) {
    console.error("Eligible students error:", err);
    return res.status(500).json({ error: "Failed to load students for form assignment" });
  }
});

// POST /api/feedback/forms
router.post("/forms", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const collegeId = req.user!.collegeId!;
    const {
      title,
      description,
      formType,
      departmentFilter,
      targetCompanyName,
      companyId,
      questions,
      deadline,
      oneResponsePerStudent,
      showResponseSummary,
      sendNotification,
      status,
      assignedStudentIds,
    } = req.body;

    if (!title) return res.status(400).json({ error: "Form title is required" });

    await client.query("BEGIN");
    const ins = await client.query(
      `INSERT INTO feedback_forms (
        college_id, company_id, title, description, form_type, department_filter,
        target_company_name, questions, deadline, one_response_per_student,
        show_response_summary, send_notification, status, published_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13, CASE WHEN $13 = 'Published' THEN NOW() ELSE NULL END)
      RETURNING *`,
      [
        collegeId,
        companyId ? Number(companyId) : null,
        title,
        description || "",
        formType || "Interview Feedback",
        departmentFilter || "All Departments",
        targetCompanyName || "",
        JSON.stringify(questions || []),
        deadline || null,
        oneResponsePerStudent ?? true,
        showResponseSummary ?? false,
        sendNotification ?? true,
        status || "Draft",
      ]
    );
    const form = ins.rows[0];

    if (Array.isArray(assignedStudentIds) && assignedStudentIds.length > 0) {
      for (const sid of assignedStudentIds) {
        await client.query(
          `INSERT INTO feedback_assignments (form_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [form.id, sid]
        );
      }
      if (form.status === "Published" && form.send_notification) {
        const stuUsers = await client.query(
          `SELECT user_id FROM students WHERE id = ANY($1::int[])`,
          [assignedStudentIds]
        );
        for (const su of stuUsers.rows) {
          await client.query(
            `INSERT INTO notifications (user_id, title, message, category, link_url)
             VALUES ($1, 'New Feedback Form Assigned', $2, 'feedback', '/student/feedback')`,
            [su.user_id, `Please submit "${form.title}".`]
          );
        }
      }
    }

    await client.query("COMMIT");
    return res.status(201).json({ form });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Create feedback form error:", err);
    return res.status(500).json({ error: "Failed to save feedback form" });
  } finally {
    client.release();
  }
});

// PUT /api/feedback/forms/:id
router.put("/forms/:id", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const collegeId = req.user!.collegeId!;
    const formId = Number(req.params.id);
    const {
      title,
      description,
      formType,
      departmentFilter,
      targetCompanyName,
      questions,
      deadline,
      oneResponsePerStudent,
      showResponseSummary,
      sendNotification,
      status,
      assignedStudentIds,
    } = req.body;

    await client.query("BEGIN");
    const upd = await client.query(
      `UPDATE feedback_forms SET
        title = COALESCE($3, title),
        description = COALESCE($4, description),
        form_type = COALESCE($5, form_type),
        department_filter = COALESCE($6, department_filter),
        target_company_name = COALESCE($7, target_company_name),
        questions = COALESCE($8::jsonb, questions),
        deadline = COALESCE($9, deadline),
        one_response_per_student = COALESCE($10, one_response_per_student),
        show_response_summary = COALESCE($11, show_response_summary),
        send_notification = COALESCE($12, send_notification),
        status = COALESCE($13, status),
        published_at = CASE WHEN $13 = 'Published' AND published_at IS NULL THEN NOW() ELSE published_at END
       WHERE id = $1 AND college_id = $2 RETURNING *`,
      [
        formId,
        collegeId,
        title ?? null,
        description ?? null,
        formType ?? null,
        departmentFilter ?? null,
        targetCompanyName ?? null,
        questions ? JSON.stringify(questions) : null,
        deadline ?? null,
        oneResponsePerStudent ?? null,
        showResponseSummary ?? null,
        sendNotification ?? null,
        status ?? null,
      ]
    );
    if (upd.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Feedback form not found" });
    }

    if (Array.isArray(assignedStudentIds)) {
      await client.query("DELETE FROM feedback_assignments WHERE form_id = $1", [formId]);
      for (const sid of assignedStudentIds) {
        await client.query(
          `INSERT INTO feedback_assignments (form_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [formId, sid]
        );
      }
    }

    await client.query("COMMIT");
    return res.json({ form: upd.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Update feedback form error:", err);
    return res.status(500).json({ error: "Failed to update feedback form" });
  } finally {
    client.release();
  }
});

// POST /api/feedback/forms/:id/duplicate
router.post("/forms/:id/duplicate", async (req: AuthedRequest, res: Response) => {
  try {
    const formId = Number(req.params.id);
    const orig = await pool.query("SELECT * FROM feedback_forms WHERE id = $1 AND college_id = $2", [
      formId,
      req.user!.collegeId,
    ]);
    if (orig.rows.length === 0) return res.status(404).json({ error: "Form not found" });
    const f = orig.rows[0];
    const ins = await pool.query(
      `INSERT INTO feedback_forms (
        college_id, company_id, title, description, form_type, department_filter,
        target_company_name, questions, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'Draft') RETURNING *`,
      [
        f.college_id,
        f.company_id,
        `${f.title} (Copy)`,
        f.description,
        f.form_type,
        f.department_filter,
        f.target_company_name,
        JSON.stringify(f.questions || []),
      ]
    );
    return res.status(201).json({ form: ins.rows[0] });
  } catch (err) {
    console.error("Duplicate form error:", err);
    return res.status(500).json({ error: "Failed to duplicate form" });
  }
});

// GET /api/feedback/forms/:id/analytics
router.get("/forms/:id/analytics", async (req: AuthedRequest, res: Response) => {
  try {
    const formId = Number(req.params.id);
    const fRes = await pool.query("SELECT * FROM feedback_forms WHERE id = $1 AND college_id = $2", [
      formId,
      req.user!.collegeId,
    ]);
    if (fRes.rows.length === 0) return res.status(404).json({ error: "Form not found" });
    const form = fRes.rows[0];

    const assignedRes = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM feedback_assignments WHERE form_id = $1",
      [formId]
    );
    const respRes = await pool.query(
      `SELECT fr.*, s.full_name AS student_name, s.enrollment_no, s.department_code, s.passing_year
       FROM feedback_responses fr
       JOIN students s ON s.id = fr.student_id
       WHERE fr.form_id = $1
       ORDER BY fr.submitted_at DESC`,
      [formId]
    );

    const responses = respRes.rows;
    const assigned = assignedRes.rows[0]?.cnt || 0;
    const submitted = responses.length;

    const expCounts: Record<string, number> = { Excellent: 0, Good: 0, Average: 0, Poor: 0 };
    const areaCounts: Record<string, number> = {};
    const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingSum = 0;

    for (const r of responses) {
      const exp = r.overall_experience || r.answers?.q1 || "Good";
      expCounts[exp] = (expCounts[exp] || 0) + 1;

      const areas = Array.isArray(r.answers?.q2) ? r.answers.q2 : [];
      for (const a of areas) {
        areaCounts[a] = (areaCounts[a] || 0) + 1;
      }

      const rating = Number(r.difficulty_rating || r.answers?.q3 || 3);
      if (rating >= 1 && rating <= 5) {
        ratingCounts[rating] = (ratingCounts[rating] || 0) + 1;
        ratingSum += rating;
      }
    }

    return res.json({
      form,
      stats: {
        assigned,
        submitted,
        pending: Math.max(0, assigned - submitted),
        responseRate: assigned > 0 ? Number(((submitted / assigned) * 100).toFixed(1)) : 0,
        avgRating: submitted > 0 ? Number((ratingSum / submitted).toFixed(1)) : 0,
      },
      experienceBreakdown: expCounts,
      areaBreakdown: areaCounts,
      ratingBreakdown: ratingCounts,
      responses,
    });
  } catch (err) {
    console.error("Feedback analytics error:", err);
    return res.status(500).json({ error: "Failed to load feedback analytics" });
  }
});

export default router;
