import { Router, Response } from "express";
import { PoolClient } from "pg";
import { metric } from "@vercel/functions";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("college"));

function normalizeNumericIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<number>();
  for (const v of raw) {
    const n = Number(v);
    if (Number.isInteger(n) && n > 0) unique.add(n);
  }
  return Array.from(unique);
}

/**
 * Syncs student and company assignments for a feedback form and notifies recipients when published.
 */
async function syncAssignmentsAndNotify(
  client: PoolClient,
  params: {
    form: any;
    audience: string;
    assignedStudentIds?: unknown;
    assignedCompanyIds?: unknown;
    notifyAllOnPublish: boolean;
    prevStudentIds?: Set<number>;
    prevCompanyIds?: Set<number>;
  }
) {
  const {
    form,
    audience,
    assignedStudentIds,
    assignedCompanyIds,
    notifyAllOnPublish,
    prevStudentIds = new Set<number>(),
    prevCompanyIds = new Set<number>(),
  } = params;

  const hasExplicitStudents = Array.isArray(assignedStudentIds);
  const hasExplicitCompanies = Array.isArray(assignedCompanyIds);
  const studentIds = (audience === "students" || audience === "both") && hasExplicitStudents
    ? normalizeNumericIds(assignedStudentIds)
    : [];
  const companyIds = (audience === "companies" || audience === "both") && hasExplicitCompanies
    ? normalizeNumericIds(assignedCompanyIds)
    : [];

  if (hasExplicitStudents || hasExplicitCompanies) {
    await client.query("DELETE FROM feedback_assignments WHERE form_id = $1", [form.id]);

    if (studentIds.length > 0) {
      await client.query(
        `INSERT INTO feedback_assignments (form_id, student_id, assignee_type)
         SELECT $1, id, 'student' FROM unnest($2::int[]) AS id
         ON CONFLICT DO NOTHING`,
        [form.id, studentIds]
      );
    }

    if (companyIds.length > 0) {
      await client.query(
        `INSERT INTO feedback_assignments (form_id, company_id, assignee_type)
         SELECT $1, id, 'company' FROM unnest($2::int[]) AS id
         ON CONFLICT DO NOTHING`,
        [form.id, companyIds]
      );
    }
  }

  if (form.status !== "Published" || !form.send_notification) return;

  const targetStudents = notifyAllOnPublish
    ? studentIds
    : studentIds.filter((id) => !prevStudentIds.has(id));
  const targetCompanies = notifyAllOnPublish
    ? companyIds
    : companyIds.filter((id) => !prevCompanyIds.has(id));

  if (targetStudents.length > 0) {
    await client.query(
      `INSERT INTO notifications (user_id, title, message, category, link_url)
       SELECT user_id, 'New Feedback Form Assigned', $2, 'feedback', '/student/feedback'
       FROM students
       WHERE id = ANY($1::int[]) AND user_id IS NOT NULL`,
      [targetStudents, `Please submit "${form.title}".`]
    );
  }

  if (targetCompanies.length > 0) {
    await client.query(
      `INSERT INTO notifications (user_id, title, message, category, link_url)
       SELECT user_id, 'New Feedback Form from College', $2, 'feedback', '/company/feedback'
       FROM companies
       WHERE id = ANY($1::int[]) AND user_id IS NOT NULL`,
      [targetCompanies, `Please submit "${form.title}".`]
    );
  }
}

function buildBreakdownStats(
  recipients: any[],
  formQuestions: any[]
): {
  stats: {
    assigned: number;
    submitted: number;
    pending: number;
    responseRate: number;
    avgRating: number;
  };
  studentStats: { assigned: number; submitted: number; pending: number; responseRate: number };
  companyStats: { assigned: number; submitted: number; pending: number; responseRate: number };
  analyticsQuestions: {
    q1Text: string;
    q2Text: string;
    q3Text: string;
    hasMc: boolean;
    hasCb: boolean;
    hasRating: boolean;
  };
  experienceBreakdown: Record<string, number>;
  areaBreakdown: Record<string, number>;
  ratingBreakdown: Record<number, number>;
} {
  const submittedRows = recipients.filter((r) => r.submission_status === "Submitted");
  const studentRows = recipients.filter((r) => r.recipient_type === "student");
  const companyRows = recipients.filter((r) => r.recipient_type === "company");

  const stuSubmitted = studentRows.filter((r) => r.submission_status === "Submitted").length;
  const compSubmitted = companyRows.filter((r) => r.submission_status === "Submitted").length;

  const assigned = recipients.length;
  const submitted = submittedRows.length;
  const pending = Math.max(0, assigned - submitted);

  const mcQ = formQuestions.find((q) => q?.type === "multiple_choice") || null;
  const cbQ = formQuestions.find((q) => q?.type === "checkboxes") || null;
  const rateQ = formQuestions.find((q) => q?.type === "rating") || null;

  const q1Fallback = mcQ || formQuestions[0];
  const q2Fallback = cbQ || formQuestions[1];
  const q3Fallback = rateQ || formQuestions[2];

  const q1Opts: string[] =
    Array.isArray(q1Fallback?.options) && q1Fallback.options.length > 0
      ? q1Fallback.options
      : ["Excellent", "Good", "Average", "Poor"];
  const q2Opts: string[] =
    Array.isArray(q2Fallback?.options) && q2Fallback.options.length > 0
      ? q2Fallback.options
      : ["Technical", "Aptitude", "HR", "Coding", "Others"];

  const expCounts: Record<string, number> = {};
  for (const opt of q1Opts) expCounts[opt] = 0;

  const areaCounts: Record<string, number> = {};
  for (const opt of q2Opts) areaCounts[opt] = 0;

  const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ratingSum = 0;
  let ratingCount = 0;

  for (const r of submittedRows) {
    const q1Key = q1Fallback?.id || "q1";
    const exp = r.answers?.[q1Key] || r.answers?.q1 || r.overall_experience;
    if (typeof exp === "string" && exp.trim()) {
      expCounts[exp] = (expCounts[exp] || 0) + 1;
    }

    const q2Key = q2Fallback?.id || "q2";
    const rawAreas = r.answers?.[q2Key] || r.answers?.q2;
    const areas = Array.isArray(rawAreas) ? rawAreas : [];
    for (const a of areas) {
      areaCounts[a] = (areaCounts[a] || 0) + 1;
    }

    const q3Key = q3Fallback?.id || "q3";
    const rawRating = r.answers?.[q3Key] ?? r.answers?.q3 ?? r.difficulty_rating;
    const rating = Number(rawRating);
    if (rawRating !== null && rawRating !== undefined && rawRating !== "" && rating >= 1 && rating <= 5) {
      const rounded = Math.round(rating);
      ratingCounts[rounded] = (ratingCounts[rounded] || 0) + 1;
      ratingSum += rounded;
      ratingCount += 1;
    }
  }

  return {
    stats: {
      assigned,
      submitted,
      pending,
      responseRate: assigned > 0 ? Number(((submitted / assigned) * 100).toFixed(1)) : 0,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
    },
    studentStats: {
      assigned: studentRows.length,
      submitted: stuSubmitted,
      pending: Math.max(0, studentRows.length - stuSubmitted),
      responseRate: studentRows.length > 0 ? Number(((stuSubmitted / studentRows.length) * 100).toFixed(1)) : 0,
    },
    companyStats: {
      assigned: companyRows.length,
      submitted: compSubmitted,
      pending: Math.max(0, companyRows.length - compSubmitted),
      responseRate: companyRows.length > 0 ? Number(((compSubmitted / companyRows.length) * 100).toFixed(1)) : 0,
    },
    analyticsQuestions: {
      q1Text: q1Fallback?.text || "Overall Feedback Breakdown",
      q2Text: q2Fallback?.text || "Selected Categories / Areas",
      q3Text: q3Fallback?.text || "Rating Distribution",
      hasMc: Boolean(mcQ),
      hasCb: Boolean(cbQ),
      hasRating: Boolean(rateQ) || ratingCount > 0,
    },
    experienceBreakdown: expCounts,
    areaBreakdown: areaCounts,
    ratingBreakdown: ratingCounts,
  };
}

// GET /api/feedback/forms
router.get("/forms", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const q = await pool.query(
      `SELECT ff.*,
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id) AS assigned_count,
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id AND fa.assignee_type = 'student') AS assigned_students_count,
              (SELECT COUNT(*)::int FROM feedback_assignments fa WHERE fa.form_id = ff.id AND fa.assignee_type = 'company') AS assigned_companies_count,
              (SELECT COUNT(*)::int FROM feedback_responses fr WHERE fr.form_id = ff.id) AS submitted_count,
              (SELECT COUNT(*)::int FROM feedback_responses fr WHERE fr.form_id = ff.id AND fr.responder_type = 'student') AS submitted_students_count,
              (SELECT COUNT(*)::int FROM feedback_responses fr WHERE fr.form_id = ff.id AND fr.responder_type = 'company') AS submitted_companies_count,
              (SELECT COUNT(*)::int FROM feedback_assignments fa
               WHERE fa.form_id = ff.id AND fa.student_id IS NOT NULL
                 AND NOT EXISTS (SELECT 1 FROM feedback_responses fr WHERE fr.form_id = ff.id AND fr.student_id = fa.student_id)
              ) AS pending_students_count,
              (SELECT COUNT(*)::int FROM feedback_assignments fa
               WHERE fa.form_id = ff.id AND fa.company_id IS NOT NULL
                 AND NOT EXISTS (SELECT 1 FROM feedback_responses fr WHERE fr.form_id = ff.id AND fr.company_id = fa.company_id)
              ) AS pending_companies_count
       FROM feedback_forms ff
       WHERE ff.college_id = $1
       ORDER BY ff.created_at DESC`,
      [collegeId]
    );

    const forms = q.rows.map((f) => {
      const pendingCount = (f.pending_students_count || 0) + (f.pending_companies_count || 0);
      return {
        ...f,
        pending_count: pendingCount,
        responseRate:
          f.assigned_count > 0 ? Number(((f.submitted_count / f.assigned_count) * 100).toFixed(1)) : 0,
      };
    });

    const statusRes = await pool.query(
      `SELECT
         fa.id::int AS assignment_id,
         fa.form_id::int AS form_id,
         ff.title AS form_title,
         ff.form_type,
         ff.status AS form_status,
         ff.target_audience,
         ff.deadline AS form_deadline,
         ff.published_at AS form_published_at,
         fa.assignee_type::text AS recipient_type,
         fa.assigned_at,
         s.id::int AS student_id,
         s.full_name AS student_name,
         s.enrollment_no,
         s.department_code,
         s.email AS student_email,
         s.admission_year,
         s.passing_year,
         CASE WHEN s.id IS NOT NULL THEN COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2) ELSE NULL END AS batch_label,
         c.id::int AS company_id,
         c.company_name,
         c.industry AS company_industry,
         c.city AS company_city,
         c.official_email AS company_email,
         c.rep_name AS company_rep_name,
         COALESCE(s.full_name, c.company_name, 'Recipient') AS recipient_name,
         COALESCE(s.enrollment_no, c.rep_name, c.industry, '') AS recipient_meta,
         COALESCE(s.department_code, c.industry, c.city, '') AS recipient_group,
         COALESCE(s.email, c.official_email, '') AS recipient_email,
         fr.id::int AS response_id,
         fr.responder_type::text AS responder_type,
         fr.answers,
         fr.overall_experience,
         fr.difficulty_rating,
         fr.submitted_at,
         CASE WHEN fr.id IS NOT NULL THEN 'Submitted' ELSE 'Pending' END AS submission_status
       FROM feedback_assignments fa
       JOIN feedback_forms ff ON ff.id = fa.form_id
       LEFT JOIN students s ON s.id = fa.student_id
       LEFT JOIN companies c ON c.id = fa.company_id
       LEFT JOIN feedback_responses fr
         ON fr.form_id = fa.form_id
        AND (
          (fa.student_id IS NOT NULL AND fr.student_id = fa.student_id)
          OR (fa.company_id IS NOT NULL AND fr.company_id = fa.company_id)
        )
       WHERE ff.college_id = $1
       UNION ALL
       SELECT
         NULL::int AS assignment_id,
         fr.form_id::int AS form_id,
         ff.title AS form_title,
         ff.form_type,
         ff.status AS form_status,
         ff.target_audience,
         ff.deadline AS form_deadline,
         ff.published_at AS form_published_at,
         fr.responder_type::text AS recipient_type,
         fr.submitted_at AS assigned_at,
         s.id::int AS student_id,
         s.full_name AS student_name,
         s.enrollment_no,
         s.department_code,
         s.email AS student_email,
         s.admission_year,
         s.passing_year,
         CASE WHEN s.id IS NOT NULL THEN COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2) ELSE NULL END AS batch_label,
         c.id::int AS company_id,
         c.company_name,
         c.industry AS company_industry,
         c.city AS company_city,
         c.official_email AS company_email,
         c.rep_name AS company_rep_name,
         COALESCE(s.full_name, c.company_name, 'Respondent') AS recipient_name,
         COALESCE(s.enrollment_no, c.rep_name, c.industry, '') AS recipient_meta,
         COALESCE(s.department_code, c.industry, c.city, '') AS recipient_group,
         COALESCE(s.email, c.official_email, '') AS recipient_email,
         fr.id::int AS response_id,
         fr.responder_type::text AS responder_type,
         fr.answers,
         fr.overall_experience,
         fr.difficulty_rating,
         fr.submitted_at,
         'Submitted'::text AS submission_status
       FROM feedback_responses fr
       JOIN feedback_forms ff ON ff.id = fr.form_id
       LEFT JOIN students s ON s.id = fr.student_id
       LEFT JOIN companies c ON c.id = fr.company_id
       WHERE ff.college_id = $1
         AND NOT EXISTS (
           SELECT 1 FROM feedback_assignments fa
           WHERE fa.form_id = fr.form_id
             AND (
               (fr.student_id IS NOT NULL AND fa.student_id = fr.student_id)
               OR (fr.company_id IS NOT NULL AND fa.company_id = fr.company_id)
             )
         )
       ORDER BY form_id DESC, submission_status DESC, submitted_at DESC NULLS LAST, recipient_name ASC`,
      [collegeId]
    );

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
    const totalPending = forms.reduce((acc, f) => acc + f.pending_count, 0);
    const totalStudentsAssigned = forms.reduce((acc, f) => acc + (f.assigned_students_count || 0), 0);
    const totalStudentsSubmitted = forms.reduce((acc, f) => acc + (f.submitted_students_count || 0), 0);
    const totalStudentsPending = forms.reduce((acc, f) => acc + (f.pending_students_count || 0), 0);
    const totalCompaniesAssigned = forms.reduce((acc, f) => acc + (f.assigned_companies_count || 0), 0);
    const totalCompaniesSubmitted = forms.reduce((acc, f) => acc + (f.submitted_companies_count || 0), 0);
    const totalCompaniesPending = forms.reduce((acc, f) => acc + (f.pending_companies_count || 0), 0);

    return res.json({
      forms,
      directFeedbacks: directRes.rows,
      submissionStatuses: statusRes.rows,
      kpis: {
        totalForms: forms.length,
        publishedForms: forms.filter((f) => f.status === "Published").length,
        totalAssigned,
        totalSubmitted,
        totalPending,
        totalStudentsAssigned,
        totalStudentsSubmitted,
        totalStudentsPending,
        totalCompaniesAssigned,
        totalCompaniesSubmitted,
        totalCompaniesPending,
        overallResponseRate: totalAssigned > 0 ? Number(((totalSubmitted / totalAssigned) * 100).toFixed(1)) : 0,
        companyDirectCount: directRes.rows.filter((d) => d.sender_role === "company").length,
      },
    });
  } catch (err) {
    console.error("Feedback forms list error:", err);
    return res.status(500).json({ error: "Failed to load feedback forms" });
  }
});

// GET /api/feedback/forms/:id/eligible-students (returns both students AND companies)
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
              COALESCE(pr.status, 'Registered') AS request_status,
              EXISTS(SELECT 1 FROM feedback_assignments fa WHERE fa.form_id = $2 AND fa.company_id = c.id) AS is_assigned
       FROM companies c
       LEFT JOIN LATERAL (
         SELECT status FROM placement_requests pr
         WHERE pr.company_id = c.id AND pr.college_id = $1
         ORDER BY pr.id DESC LIMIT 1
       ) pr ON true
       ORDER BY CASE WHEN pr.status = 'Accepted' THEN 0 WHEN pr.status = 'Pending' THEN 1 ELSE 2 END, c.company_name ASC`,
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

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: "Form title is required" });
    }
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
        String(title).trim(),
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

    await syncAssignmentsAndNotify(client, {
      form,
      audience,
      assignedStudentIds,
      assignedCompanyIds,
      notifyAllOnPublish: true,
    });

    await client.query("COMMIT");
    metric("feedback.form_saved", 1, { outcome: "success", action: "create", status: effectiveStatus });
    return res.status(201).json({ form });
  } catch (err) {
    await client.query("ROLLBACK");
    metric("feedback.form_saved", 1, { outcome: "error", action: "create" });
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
    const existingRes = await client.query(
      "SELECT id, status FROM feedback_forms WHERE id = $1 AND college_id = $2",
      [formId, collegeId]
    );
    if (existingRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Feedback form not found" });
    }
    const prevStatus = existingRes.rows[0].status;
    const prevAssignRes = await client.query(
      "SELECT student_id, company_id FROM feedback_assignments WHERE form_id = $1",
      [formId]
    );
    const prevStudentIds = new Set<number>(
      prevAssignRes.rows.map((r) => r.student_id).filter((id) => Number.isInteger(id))
    );
    const prevCompanyIds = new Set<number>(
      prevAssignRes.rows.map((r) => r.company_id).filter((id) => Number.isInteger(id))
    );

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
        title ? String(title).trim() : null,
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

    const updatedForm = upd.rows[0];
    await syncAssignmentsAndNotify(client, {
      form: updatedForm,
      audience: updatedForm.target_audience,
      assignedStudentIds,
      assignedCompanyIds,
      notifyAllOnPublish: prevStatus !== "Published" && updatedForm.status === "Published",
      prevStudentIds,
      prevCompanyIds,
    });

    await client.query("COMMIT");
    metric("feedback.form_saved", 1, { outcome: "success", action: "update", status: updatedForm.status });
    return res.json({ form: updatedForm });
  } catch (err) {
    await client.query("ROLLBACK");
    metric("feedback.form_saved", 1, { outcome: "error", action: "update" });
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

// POST /api/feedback/direct (College gives direct feedback to Student or Company)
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

    const recipientsQ = await pool.query(
      `SELECT
         fa.id::int AS assignment_id,
         fa.assignee_type::text AS recipient_type,
         fa.assigned_at,
         s.id::int AS student_id,
         s.full_name AS student_name,
         s.enrollment_no,
         s.department_code,
         s.email AS student_email,
         s.admission_year,
         s.passing_year,
         CASE WHEN s.id IS NOT NULL THEN COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2) ELSE NULL END AS batch_label,
         c.id::int AS company_id,
         c.company_name,
         c.industry AS company_industry,
         c.city AS company_city,
         c.official_email AS company_email,
         c.rep_name AS company_rep_name,
         COALESCE(s.full_name, c.company_name, 'Recipient') AS respondent_name,
         COALESCE(s.enrollment_no, c.rep_name, c.industry, '') AS respondent_meta,
         COALESCE(s.department_code, c.industry, c.city, '') AS respondent_group,
         COALESCE(s.email, c.official_email, '') AS respondent_email,
         fr.id::int AS id,
         fr.id::int AS response_id,
         COALESCE(fr.responder_type, fa.assignee_type)::text AS responder_type,
         fr.answers,
         fr.overall_experience,
         fr.difficulty_rating,
         fr.submitted_at,
         CASE WHEN fr.id IS NOT NULL THEN 'Submitted' ELSE 'Pending' END AS submission_status
       FROM feedback_assignments fa
       LEFT JOIN students s ON s.id = fa.student_id
       LEFT JOIN companies c ON c.id = fa.company_id
       LEFT JOIN feedback_responses fr
         ON fr.form_id = fa.form_id
        AND (
          (fa.student_id IS NOT NULL AND fr.student_id = fa.student_id)
          OR (fa.company_id IS NOT NULL AND fr.company_id = fa.company_id)
        )
       WHERE fa.form_id = $1
       UNION ALL
       SELECT
         NULL::int AS assignment_id,
         fr.responder_type::text AS recipient_type,
         fr.submitted_at AS assigned_at,
         s.id::int AS student_id,
         s.full_name AS student_name,
         s.enrollment_no,
         s.department_code,
         s.email AS student_email,
         s.admission_year,
         s.passing_year,
         CASE WHEN s.id IS NOT NULL THEN COALESCE(s.admission_year, 2022) || ' – ' || RIGHT(COALESCE(s.passing_year, 2026)::text, 2) ELSE NULL END AS batch_label,
         c.id::int AS company_id,
         c.company_name,
         c.industry AS company_industry,
         c.city AS company_city,
         c.official_email AS company_email,
         c.rep_name AS company_rep_name,
         COALESCE(s.full_name, c.company_name, 'Respondent') AS respondent_name,
         COALESCE(s.enrollment_no, c.rep_name, c.industry, '') AS respondent_meta,
         COALESCE(s.department_code, c.industry, c.city, '') AS respondent_group,
         COALESCE(s.email, c.official_email, '') AS respondent_email,
         fr.id::int AS id,
         fr.id::int AS response_id,
         fr.responder_type::text AS responder_type,
         fr.answers,
         fr.overall_experience,
         fr.difficulty_rating,
         fr.submitted_at,
         'Submitted'::text AS submission_status
       FROM feedback_responses fr
       LEFT JOIN students s ON s.id = fr.student_id
       LEFT JOIN companies c ON c.id = fr.company_id
       WHERE fr.form_id = $1
         AND NOT EXISTS (
           SELECT 1 FROM feedback_assignments fa
           WHERE fa.form_id = fr.form_id
             AND (
               (fr.student_id IS NOT NULL AND fa.student_id = fr.student_id)
               OR (fr.company_id IS NOT NULL AND fa.company_id = fr.company_id)
             )
         )
       ORDER BY submission_status DESC, submitted_at DESC NULLS LAST, respondent_name ASC`,
      [formId]
    );

    const allRecipients = recipientsQ.rows;
    const filterOptions = {
      departments: Array.from(new Set(allRecipients.map((r) => r.department_code).filter(Boolean))),
      batches: Array.from(new Set(allRecipients.map((r) => r.batch_label).filter(Boolean))),
    };

    const hasDeptFilter = Boolean(department && department !== "All Departments");
    const hasBatchFilter = Boolean(batch && batch !== "All Batches");

    const filteredRecipients = allRecipients.filter((r) => {
      if (hasDeptFilter) {
        if (r.recipient_type !== "student" || r.department_code !== department) return false;
      }
      if (hasBatchFilter) {
        if (r.recipient_type !== "student" || r.batch_label !== batch) return false;
      }
      return true;
    });

    const formQuestions: any[] = Array.isArray(form.questions) ? form.questions : [];
    const analysis = buildBreakdownStats(filteredRecipients, formQuestions);
    const responses = filteredRecipients.filter((r) => r.submission_status === "Submitted");

    return res.json({
      form,
      filterOptions,
      ...analysis,
      responses,
      recipients: filteredRecipients,
    });
  } catch (err) {
    console.error("Feedback analytics error:", err);
    return res.status(500).json({ error: "Failed to load feedback analytics" });
  }
});

export default router;
