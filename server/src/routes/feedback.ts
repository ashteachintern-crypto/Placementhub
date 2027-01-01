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
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id AND fa.assignee_type = 'student') AS assigned_students_count,
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id AND fa.assignee_type = 'company') AS assigned_companies_count,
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

    const directRes = await pool.query(
      `SELECT df.*,
              comp.company_name AS sender_company_name,
              t_comp.company_name AS target_company_name,
              stu.full_name AS target_student_name,
              stu.enrollment_no AS target_student_roll
       FROM direct_feedbacks df
       LEFT JOIN companies comp ON comp.id = df.sender_company_id
       LEFT JOIN companies t_comp ON t_comp.id = df.target_company_id
       LEFT JOIN students stu ON stu.id = df.target_student_id
       WHERE df.target_college_id = $1 OR df.sender_college_id = $1
       ORDER BY df.created_at DESC`,
      [collegeId]
    );

    const totalAssigned = forms.reduce((acc, f) => acc + f.assigned_count, 0);
    const totalSubmitted = forms.reduce((acc, f) => acc + f.submitted_count, 0);

    return res.json({
      forms,
      directFeedbacks: directRes.rows,
      kpis: {
        totalForms: forms.length,
        totalAssigned,
        totalSubmitted,
        overallResponseRate: totalAssigned > 0 ? Number(((totalSubmitted / totalAssigned) * 100).toFixed(1)) : 0,
        companyDirectCount: directRes.rows.filter((d) => d.sender_role === "company").length,
      },
    });
  } catch (err) {
    console.error("Feedback forms list error:", err);
    return res.status(500).json({ error: "Failed to load feedback forms" });
  }
});

// GET /api/feedback/forms/:id/eligible-students (returns both students AND companies!)
router.get("/forms/:id/eligible-students", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const formId = Number(req.params.id);
    const stuQ = await pool.query(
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

    const compQ = await pool.query(
      `SELECT c.id, c.company_name, c.industry, c.city, c.official_email, c.rep_name,
              COALESCE(pr.status, 'Partner') AS request_status,
              EXISTS(SELECT 1 FROM feedback_assignments fa WHERE fa.form_id = $2 AND fa.company_id = c.id) AS is_assigned
       FROM companies c
       LEFT JOIN LATERAL (
         SELECT status FROM placement_requests pr
         WHERE pr.company_id = c.id AND pr.college_id = $1
         ORDER BY pr.id DESC LIMIT 1
       ) pr ON true
       ORDER BY CASE WHEN pr.status = 'Accepted' THEN 0 ELSE 1 END, c.company_name ASC`,
      [collegeId, formId]
    );

    return res.json({ students: stuQ.rows, companies: compQ.rows });
  } catch (err) {
    console.error("Eligible audience error:", err);
    return res.status(500).json({ error: "Failed to load audience for form assignment" });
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
      targetAudience,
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
      assignedCompanyIds,
    } = req.body;

    if (!title) return res.status(400).json({ error: "Form title is required" });
    const audience = ["students", "companies", "both"].includes(targetAudience) ? targetAudience : "students";

    const effectiveStatus = status || "Draft";
    const publishedAtValue = effectiveStatus === "Published" ? new Date() : null;

    await client.query("BEGIN");
    const ins = await client.query(
      `INSERT INTO feedback_forms (
        college_id, company_id, created_by_role, target_audience, title, description, form_type,
        department_filter, target_company_name, questions, deadline, one_response_per_student,
        show_response_summary, send_notification, status, published_at
      ) VALUES ($1,$2,'college',$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        collegeId,
        companyId ? Number(companyId) : null,
        audience,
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
        effectiveStatus,
        publishedAtValue,
      ]
    );
    const form = ins.rows[0];

    if ((audience === "students" || audience === "both") && Array.isArray(assignedStudentIds) && assignedStudentIds.length > 0) {
      for (const sid of assignedStudentIds) {
        await client.query(
          `INSERT INTO feedback_assignments (form_id, student_id, assignee_type) VALUES ($1, $2, 'student') ON CONFLICT DO NOTHING`,
          [form.id, sid]
        );
      }
      if (form.status === "Published" && form.send_notification) {
        const stuUsers = await client.query(
          `SELECT user_id FROM students WHERE id = ANY($1::int[]) AND user_id IS NOT NULL`,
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

    if ((audience === "companies" || audience === "both") && Array.isArray(assignedCompanyIds) && assignedCompanyIds.length > 0) {
      for (const cid of assignedCompanyIds) {
        await client.query(
          `INSERT INTO feedback_assignments (form_id, company_id, assignee_type) VALUES ($1, $2, 'company') ON CONFLICT DO NOTHING`,
          [form.id, cid]
        );
      }
      if (form.status === "Published" && form.send_notification) {
        const compUsers = await client.query(
          `SELECT user_id FROM companies WHERE id = ANY($1::int[]) AND user_id IS NOT NULL`,
          [assignedCompanyIds]
        );
        for (const cu of compUsers.rows) {
          await client.query(
            `INSERT INTO notifications (user_id, title, message, category, link_url)
             VALUES ($1, 'New Feedback Form from College', $2, 'feedback', '/company/feedback')`,
            [cu.user_id, `Please submit "${form.title}".`]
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
      targetAudience,
      departmentFilter,
      targetCompanyName,
      questions,
      deadline,
      oneResponsePerStudent,
      showResponseSummary,
      sendNotification,
      status,
      assignedStudentIds,
      assignedCompanyIds,
    } = req.body;

    const audience = ["students", "companies", "both"].includes(targetAudience) ? targetAudience : null;

    await client.query("BEGIN");
    const upd = await client.query(
      `UPDATE feedback_forms SET
        title = COALESCE($3, title),
        description = COALESCE($4, description),
        form_type = COALESCE($5, form_type),
        target_audience = COALESCE($6, target_audience),
        department_filter = COALESCE($7, department_filter),
        target_company_name = COALESCE($8, target_company_name),
        questions = COALESCE($9::jsonb, questions),
        deadline = COALESCE($10, deadline),
        one_response_per_student = COALESCE($11, one_response_per_student),
        show_response_summary = COALESCE($12, show_response_summary),
        send_notification = COALESCE($13, send_notification),
        status = COALESCE($14::varchar, status),
        published_at = CASE WHEN $14::varchar = 'Published' AND published_at IS NULL THEN NOW() ELSE published_at END
       WHERE id = $1 AND college_id = $2 RETURNING *`,
      [
        formId,
        collegeId,
        title ?? null,
        description ?? null,
        formType ?? null,
        audience,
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
    const effectiveAudience = upd.rows[0].target_audience;

    if (Array.isArray(assignedStudentIds) || Array.isArray(assignedCompanyIds)) {
      await client.query("DELETE FROM feedback_assignments WHERE form_id = $1", [formId]);
      if ((effectiveAudience === "students" || effectiveAudience === "both") && Array.isArray(assignedStudentIds)) {
        for (const sid of assignedStudentIds) {
          await client.query(
            `INSERT INTO feedback_assignments (form_id, student_id, assignee_type) VALUES ($1, $2, 'student') ON CONFLICT DO NOTHING`,
            [formId, sid]
          );
        }
      }
      if ((effectiveAudience === "companies" || effectiveAudience === "both") && Array.isArray(assignedCompanyIds)) {
        for (const cid of assignedCompanyIds) {
          await client.query(
            `INSERT INTO feedback_assignments (form_id, company_id, assignee_type) VALUES ($1, $2, 'company') ON CONFLICT DO NOTHING`,
            [formId, cid]
          );
        }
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
        college_id, company_id, target_audience, title, description, form_type, department_filter,
        target_company_name, questions, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,'Draft') RETURNING *`,
      [
        f.college_id,
        f.company_id,
        f.target_audience || "students",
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

// POST /api/feedback/direct (College gives direct feedback to Student or Company!)
router.post("/direct", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const { targetScope, targetStudentId, targetCompanyId, category, rating, overallExperience, comments, areas } =
      req.body;
    if (!comments) return res.status(400).json({ error: "Feedback comments are required" });

    const ins = await pool.query(
      `INSERT INTO direct_feedbacks (
        sender_role, sender_college_id, target_scope, target_college_id,
        target_student_id, target_company_id, category, rating, overall_experience, comments, areas
      ) VALUES ('college', $1, $2, $1, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        collegeId,
        targetScope || "student",
        targetStudentId ? Number(targetStudentId) : null,
        targetCompanyId ? Number(targetCompanyId) : null,
        category || "Placement & Performance Feedback",
        Number(rating) || 5,
        overallExperience || "Excellent",
        comments,
        areas || [],
      ]
    );
    return res.status(201).json({ directFeedback: ins.rows[0] });
  } catch (err) {
    console.error("College direct feedback error:", err);
    return res.status(500).json({ error: "Failed to send feedback" });
  }
});

// GET /api/feedback/forms/:id/analytics
router.get("/forms/:id/analytics", async (req: AuthedRequest, res: Response) => {
  try {
    const formId = Number(req.params.id);
    const { department, batch } = req.query as { department?: string; batch?: string };
    const fRes = await pool.query("SELECT * FROM feedback_forms WHERE id = $1 AND college_id = $2", [
      formId,
      req.user!.collegeId,
    ]);
    if (fRes.rows.length === 0) return res.status(404).json({ error: "Form not found" });
    const form = fRes.rows[0];

    const assignedRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt
       FROM feedback_assignments fa
       LEFT JOIN students s ON s.id = fa.student_id
       WHERE fa.form_id = $1
         AND ($2::text = 'All Departments' OR fa.student_id IS NULL OR s.department_code = $2)
         AND ($3::text = 'All Batches' OR fa.student_id IS NULL OR (COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2)) = $3)`,
      [
        formId,
        department && department !== "All Departments" ? department : "All Departments",
        batch && batch !== "All Batches" ? batch : "All Batches",
      ]
    );
    const respRes = await pool.query(
      `SELECT fr.*,
              COALESCE(s.full_name, c.company_name, 'Respondent') AS respondent_name,
              COALESCE(s.enrollment_no, c.industry, '') AS respondent_meta,
              COALESCE(s.department_code, c.city, '') AS respondent_group,
              s.full_name AS student_name,
              s.enrollment_no,
              s.department_code,
              s.email AS student_email,
              s.admission_year,
              s.passing_year,
              CASE WHEN s.id IS NOT NULL THEN COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2) ELSE 'Partner' END AS batch_label,
              c.company_name
       FROM feedback_responses fr
       LEFT JOIN students s ON s.id = fr.student_id
       LEFT JOIN companies c ON c.id = fr.company_id
       WHERE fr.form_id = $1
       ORDER BY fr.submitted_at DESC`,
      [formId]
    );

    const allResponses = respRes.rows;
    const filterOptions = {
      departments: Array.from(new Set(allResponses.map((r) => r.department_code).filter(Boolean))),
      batches: Array.from(new Set(allResponses.map((r) => r.batch_label).filter((b) => b && b !== "Partner"))),
    };

    const responses = allResponses.filter((r) => {
      if (department && department !== "All Departments" && r.department_code !== department) return false;
      if (batch && batch !== "All Batches" && r.batch_label !== batch) return false;
      return true;
    });

    const assigned = assignedRes.rows[0]?.cnt || 0;
    const submitted = responses.length;

    const formQuestions: any[] = Array.isArray(form.questions) ? form.questions : [];
    const q1Opts: string[] =
      Array.isArray(formQuestions[0]?.options) && formQuestions[0].options.length > 0
        ? formQuestions[0].options
        : ["Excellent", "Good", "Average", "Poor"];
    const q2Opts: string[] =
      Array.isArray(formQuestions[1]?.options) && formQuestions[1].options.length > 0
        ? formQuestions[1].options
        : ["Technical", "Aptitude", "HR", "Coding", "Others"];

    const expCounts: Record<string, number> = {};
    for (const opt of q1Opts) expCounts[opt] = 0;

    const areaCounts: Record<string, number> = {};
    for (const opt of q2Opts) areaCounts[opt] = 0;

    const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingSum = 0;

    for (const r of responses) {
      const q1Key = formQuestions[0]?.id || "q1";
      const exp = r.overall_experience || r.answers?.[q1Key] || r.answers?.q1 || q1Opts[1] || "Good";
      expCounts[exp] = (expCounts[exp] || 0) + 1;

      const q2Key = formQuestions[1]?.id || "q2";
      const rawAreas = r.answers?.[q2Key] || r.answers?.q2;
      const areas = Array.isArray(rawAreas) ? rawAreas : [];
      for (const a of areas) {
        areaCounts[a] = (areaCounts[a] || 0) + 1;
      }

      const q3Key = formQuestions[2]?.id || "q3";
      const rating = Number(r.difficulty_rating || r.answers?.[q3Key] || r.answers?.q3 || 3);
      if (rating >= 1 && rating <= 5) {
        ratingCounts[rating] = (ratingCounts[rating] || 0) + 1;
        ratingSum += rating;
      }
    }

    return res.json({
      form,
      filterOptions,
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
