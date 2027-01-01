import { Router, Response } from "express";
import crypto from "crypto";
import { metric } from "@vercel/functions";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("college"));

let cvTemplateColPromise: Promise<void> | null = null;
async function ensureCollegeCvTemplateColumn() {
  if (!cvTemplateColPromise) {
    cvTemplateColPromise = (async () => {
      await pool.query(`ALTER TABLE colleges ADD COLUMN IF NOT EXISTS institutional_cv_template JSONB`);
    })().catch((err) => {
      cvTemplateColPromise = null;
      throw err;
    });
  }
  return cvTemplateColPromise;
}

let placementPublishColPromise: Promise<void> | null = null;
async function ensurePlacementRequestPublishColumns() {
  if (!placementPublishColPromise) {
    placementPublishColPromise = (async () => {
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_to_students BOOLEAN NOT NULL DEFAULT FALSE`);
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_audience VARCHAR(150) DEFAULT 'All Eligible Students'`);
      await pool.query(`ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ`);
    })().catch((err) => {
      placementPublishColPromise = null;
      throw err;
    });
  }
  return placementPublishColPromise;
}

// GET /api/college/profile
router.get("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    const q = await pool.query("SELECT * FROM colleges WHERE id = $1", [req.user!.collegeId]);
    return res.json({ college: q.rows[0] || null });
  } catch (err) {
    console.error("College profile get error:", err);
    return res.status(500).json({ error: "Failed to load college profile" });
  }
});

// PUT /api/college/profile
router.put("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    const {
      collegeName,
      collegeType,
      establishedYear,
      affiliatedUniversity,
      accreditation,
      website,
      officialEmail,
      contactNumber,
      country,
      state,
      city,
      pincode,
      fullAddress,
      officerName,
      officerDesignation,
      officerEmail,
      officerMobile,
      officerAlternateNumber,
      programsSummary,
      bannerImageUrl,
    } = req.body;

    if (typeof bannerImageUrl === "string" && bannerImageUrl.length > 2_000_000) {
      return res.status(400).json({ error: "Profile photo is too large (max ~1.5 MB encoded)." });
    }
    const hasBannerUpdate = bannerImageUrl !== undefined;

    const upd = await pool.query(
      `UPDATE colleges SET
        college_name = COALESCE($2, college_name),
        college_type = COALESCE($3, college_type),
        established_year = COALESCE($4, established_year),
        affiliated_university = COALESCE($5, affiliated_university),
        accreditation = COALESCE($6, accreditation),
        website = COALESCE($7, website),
        official_email = COALESCE($8, official_email),
        contact_number = COALESCE($9, contact_number),
        country = COALESCE($10, country),
        state = COALESCE($11, state),
        city = COALESCE($12, city),
        pincode = COALESCE($13, pincode),
        full_address = COALESCE($14, full_address),
        officer_name = COALESCE($15, officer_name),
        officer_designation = COALESCE($16, officer_designation),
        officer_email = COALESCE($17, officer_email),
        officer_mobile = COALESCE($18, officer_mobile),
        officer_alternate_number = COALESCE($19, officer_alternate_number),
        programs_summary = COALESCE($20, programs_summary),
        banner_image_url = CASE WHEN $21::boolean THEN $22 ELSE banner_image_url END
       WHERE id = $1 RETURNING *`,
      [
        req.user!.collegeId,
        collegeName,
        collegeType,
        establishedYear ? Number(establishedYear) : null,
        affiliatedUniversity,
        accreditation,
        website,
        officialEmail,
        contactNumber,
        country,
        state,
        city,
        pincode,
        fullAddress,
        officerName,
        officerDesignation,
        officerEmail,
        officerMobile,
        officerAlternateNumber,
        programsSummary,
        hasBannerUpdate,
        hasBannerUpdate ? bannerImageUrl || null : null,
      ]
    );
    return res.json({ college: upd.rows[0] });
  } catch (err) {
    console.error("College profile update error:", err);
    return res.status(500).json({ error: "Failed to update college profile" });
  }
});

// POST /api/college/profile/regenerate-code
router.post("/profile/regenerate-code", async (req: AuthedRequest, res: Response) => {
  try {
    const cRes = await pool.query("SELECT college_name FROM colleges WHERE id = $1", [req.user!.collegeId]);
    const base = (cRes.rows[0]?.college_name || "CLG").replace(/[^A-Za-z]/g, "").slice(0, 5).toUpperCase() || "CLG";
    const newCode = `${base}${Math.floor(100 + Math.random() * 900)}`;
    const upd = await pool.query("UPDATE colleges SET college_code = $1 WHERE id = $2 RETURNING *", [
      newCode,
      req.user!.collegeId,
    ]);
    return res.json({ college: upd.rows[0] });
  } catch (err) {
    console.error("Regenerate code error:", err);
    return res.status(500).json({ error: "Failed to regenerate college code" });
  }
});

// GET /api/college/departments
router.get("/departments", async (req: AuthedRequest, res: Response) => {
  try {
    const q = await pool.query(
      `SELECT d.*,
              (SELECT COUNT(*)::int FROM students s WHERE s.college_id = d.college_id AND s.department_code = d.code) AS connected_students
       FROM departments d
       WHERE d.college_id = $1
       ORDER BY d.id ASC`,
      [req.user!.collegeId]
    );
    return res.json({ departments: q.rows });
  } catch (err) {
    console.error("Departments list error:", err);
    return res.status(500).json({ error: "Failed to load departments" });
  }
});

// POST /api/college/departments
router.post("/departments", async (req: AuthedRequest, res: Response) => {
  try {
    const { name, code, degreeProgram, subAdminName, subAdminEmail, subAdminPhone, subAdminRole, totalStudents } =
      req.body;
    if (!name || !code) return res.status(400).json({ error: "Department name and code are required" });
    const ins = await pool.query(
      `INSERT INTO departments (college_id, name, code, degree_program, sub_admin_name, sub_admin_email, sub_admin_phone, sub_admin_role, total_students)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        req.user!.collegeId,
        name,
        code.toUpperCase(),
        degreeProgram || "B.Tech",
        subAdminName || "",
        subAdminEmail || "",
        subAdminPhone || "",
        subAdminRole || "Department Placement Coordinator",
        Number(totalStudents) || 120,
      ]
    );
    return res.status(201).json({ department: ins.rows[0] });
  } catch (err) {
    console.error("Create department error:", err);
    return res.status(500).json({ error: "Failed to create department" });
  }
});

// PUT /api/college/departments/:id
router.put("/departments/:id", async (req: AuthedRequest, res: Response) => {
  try {
    const { name, code, degreeProgram, subAdminName, subAdminEmail, subAdminPhone, subAdminRole, totalStudents, status } =
      req.body;
    const upd = await pool.query(
      `UPDATE departments SET
        name = COALESCE($3, name),
        code = COALESCE($4, code),
        degree_program = COALESCE($5, degree_program),
        sub_admin_name = COALESCE($6, sub_admin_name),
        sub_admin_email = COALESCE($7, sub_admin_email),
        sub_admin_phone = COALESCE($8, sub_admin_phone),
        sub_admin_role = COALESCE($9, sub_admin_role),
        total_students = COALESCE($10, total_students),
        status = COALESCE($11, status)
       WHERE id = $1 AND college_id = $2 RETURNING *`,
      [
        Number(req.params.id),
        req.user!.collegeId,
        name,
        code,
        degreeProgram,
        subAdminName,
        subAdminEmail,
        subAdminPhone,
        subAdminRole,
        totalStudents !== undefined ? Number(totalStudents) : null,
        status,
      ]
    );
    return res.json({ department: upd.rows[0] });
  } catch (err) {
    console.error("Update department error:", err);
    return res.status(500).json({ error: "Failed to update department" });
  }
});

// DELETE /api/college/departments/:id
router.delete("/departments/:id", async (req: AuthedRequest, res: Response) => {
  try {
    await pool.query("DELETE FROM departments WHERE id = $1 AND college_id = $2", [
      Number(req.params.id),
      req.user!.collegeId,
    ]);
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete department error:", err);
    return res.status(500).json({ error: "Failed to delete department" });
  }
});

// GET /api/college/students
router.get("/students", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureCollegeCvTemplateColumn();
    const collegeId = req.user!.collegeId!;
    const studentsRes = await pool.query(
      `SELECT s.*,
              latest_app.company_name AS latest_company,
              latest_app.status AS placement_status,
              latest_app.role_applied AS latest_role,
              next_int.scheduled_date AS next_interview_date,
              next_int.start_time AS next_interview_time,
              next_int.location_or_venue AS next_interview_venue
       FROM students s
       LEFT JOIN LATERAL (
         SELECT a.status, a.role_applied, comp.company_name
         FROM applications a
         JOIN companies comp ON comp.id = a.company_id
         WHERE a.student_id = s.id AND a.college_id = $1
         ORDER BY a.updated_at DESC, a.id DESC LIMIT 1
       ) latest_app ON true
       LEFT JOIN LATERAL (
         SELECT i.scheduled_date, i.start_time, i.location_or_venue
         FROM interviews i
         WHERE i.college_id = $1 AND (i.student_id = s.id OR i.student_id IS NULL)
         ORDER BY i.scheduled_date ASC LIMIT 1
       ) next_int ON true
       WHERE s.college_id = $1
       ORDER BY s.id ASC`,
      [collegeId]
    );

    const requestsRes = await pool.query(
      `SELECT cjr.*, s.email AS student_email, s.mobile AS student_mobile, s.cgpa
       FROM college_join_requests cjr
       JOIN students s ON s.id = cjr.student_id
       WHERE cjr.college_id = $1
       ORDER BY CASE WHEN cjr.status = 'Pending' THEN 0 ELSE 1 END, cjr.created_at DESC`,
      [collegeId]
    );

    const upcomingRes = await pool.query(
      `SELECT i.*, comp.company_name, s.full_name AS student_name, s.enrollment_no
       FROM interviews i
       JOIN companies comp ON comp.id = i.company_id
       LEFT JOIN students s ON s.id = i.student_id
       WHERE i.college_id = $1 AND i.status != 'Cancelled'
       ORDER BY i.scheduled_date ASC
       LIMIT 10`,
      [collegeId]
    );

    const colRes = await pool.query(
      "SELECT college_code, required_student_fields, institutional_cv_sections, institutional_cv_template FROM colleges WHERE id = $1",
      [collegeId]
    );

    const students = studentsRes.rows;
    const kpis = {
      totalStudents: students.length,
      shortlisted: students.filter((s) => s.placement_status === "Shortlisted").length,
      selected: students.filter((s) => s.placement_status === "Hired").length,
      rejected: students.filter((s) => s.placement_status === "Rejected").length,
      upcomingInterviews: upcomingRes.rows.length,
    };

    return res.json({
      students,
      joinRequests: requestsRes.rows,
      upcomingInterviews: upcomingRes.rows,
      kpis,
      collegeCode: colRes.rows[0]?.college_code || "",
      requiredStudentFields: colRes.rows[0]?.required_student_fields || [],
      institutionalCvSections: colRes.rows[0]?.institutional_cv_sections || [],
      institutionalCvTemplate: colRes.rows[0]?.institutional_cv_template || null,
    });
  } catch (err) {
    console.error("College students error:", err);
    return res.status(500).json({ error: "Failed to load students" });
  }
});

// POST /api/college/students (Manual or Bulk)
router.post("/students", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const collegeId = req.user!.collegeId!;
    const items: any[] = Array.isArray(req.body.students) ? req.body.students : [req.body];
    const bcrypt = await import("bcryptjs");
    const defaultHash = await bcrypt.default.hash(crypto.randomBytes(12).toString("hex"), 10);

    await client.query("BEGIN");
    const created: any[] = [];
    for (const item of items) {
      if (!item.fullName || !item.email) continue;
      const emailLower = item.email.trim().toLowerCase();
      let userRow = (await client.query("SELECT * FROM users WHERE LOWER(email) = $1", [emailLower])).rows[0];
      if (!userRow) {
        userRow = (
          await client.query(
            `INSERT INTO users (role, email, mobile, password_hash, full_name)
             VALUES ('student', $1, $2, $3, $4) RETURNING *`,
            [emailLower, item.mobile || "", defaultHash, item.fullName]
          )
        ).rows[0];
      }
      const existingStudent = (await client.query("SELECT * FROM students WHERE user_id = $1", [userRow.id])).rows[0];
      if (existingStudent) {
        const upd = await client.query(
          `UPDATE students SET college_id = $1, enrollment_no = COALESCE($2, enrollment_no),
           department_code = COALESCE($3, department_code), course_name = COALESCE($4, course_name),
           admission_year = COALESCE($5, admission_year), cgpa = COALESCE($6, cgpa)
           WHERE id = $7 RETURNING *`,
          [
            collegeId,
            item.enrollmentNo || null,
            item.departmentCode || null,
            item.courseName || null,
            item.admissionYear ? Number(item.admissionYear) : null,
            item.cgpa ? Number(item.cgpa) : null,
            existingStudent.id,
          ]
        );
        created.push(upd.rows[0]);
      } else {
        const ins = await client.query(
          `INSERT INTO students (
            user_id, college_id, full_name, enrollment_no, department_code,
            course_name, admission_year, passing_year, email, mobile, cgpa
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
          [
            userRow.id,
            collegeId,
            item.fullName,
            item.enrollmentNo || "",
            item.departmentCode || "",
            item.courseName || "",
            item.admissionYear ? Number(item.admissionYear) : null,
            item.passingYear ? Number(item.passingYear) : null,
            emailLower,
            item.mobile || "",
            item.cgpa ? Number(item.cgpa) : 0,
          ]
        );
        created.push(ins.rows[0]);
      }
    }
    await client.query("COMMIT");
    return res.status(201).json({ students: created });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Add students error:", err);
    return res.status(500).json({ error: "Failed to add students" });
  } finally {
    client.release();
  }
});

// DELETE /api/college/students/:id (Unlink student from college)
router.delete("/students/:id", async (req: AuthedRequest, res: Response) => {
  try {
    await pool.query("UPDATE students SET college_id = NULL WHERE id = $1 AND college_id = $2", [
      Number(req.params.id),
      req.user!.collegeId,
    ]);
    return res.json({ removed: true });
  } catch (err) {
    console.error("Remove student error:", err);
    return res.status(500).json({ error: "Failed to remove student" });
  }
});

// POST /api/college/student-requests/:id/respond
router.post("/student-requests/:id/respond", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const reqId = Number(req.params.id);
    const { action, rejectionReason } = req.body as { action: "Accept" | "Reject"; rejectionReason?: string };
    const collegeId = req.user!.collegeId!;

    const jrRes = await client.query(
      "SELECT * FROM college_join_requests WHERE id = $1 AND college_id = $2",
      [reqId, collegeId]
    );
    if (jrRes.rows.length === 0) return res.status(404).json({ error: "Student join request not found" });
    const jr = jrRes.rows[0];

    await client.query("BEGIN");
    const status = action === "Accept" ? "Accepted" : "Rejected";
    const upd = await client.query(
      `UPDATE college_join_requests
       SET status = $1, rejection_reason = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [status, action === "Reject" ? rejectionReason || "Details did not match admission records." : null, reqId]
    );

    if (action === "Accept") {
      const deptRes = await client.query(
        "SELECT id FROM departments WHERE college_id = $1 AND LOWER(code) = LOWER($2) LIMIT 1",
        [collegeId, jr.department_code]
      );
      const deptId = deptRes.rows[0]?.id || null;

      await client.query(
        `UPDATE students
         SET college_id = $1,
             department_id = COALESCE($10, department_id),
             enrollment_no = $2,
             department_code = $3,
             course_name = $4,
             admission_year = $5,
             semester = $6,
             custom_details = COALESCE($7::jsonb, custom_details),
             cv_data = CASE WHEN $8::jsonb IS NOT NULL AND $8::jsonb != '{}'::jsonb THEN $8::jsonb ELSE cv_data END
         WHERE id = $9`,
        [
          collegeId,
          jr.enrollment_no,
          jr.department_code,
          jr.course_name,
          jr.admission_year,
          jr.semester,
          JSON.stringify(jr.custom_details || {}),
          JSON.stringify(jr.cv_snapshot || {}),
          jr.student_id,
          deptId,
        ]
      );
    }

    const stuUser = await client.query("SELECT user_id FROM students WHERE id = $1", [jr.student_id]);
    if (stuUser.rows[0]) {
      const colInfo = await client.query("SELECT college_name, college_code FROM colleges WHERE id = $1", [collegeId]);
      const colName = colInfo.rows[0]?.college_name || "Your college";

      await client.query(
        `INSERT INTO notifications (user_id, title, message, category, link_url)
         VALUES ($1, $2, $3, 'college', '/student/college')`,
        [
          stuUser.rows[0].user_id,
          action === "Accept" ? "College Request Accepted" : "College Request Rejected",
          action === "Accept"
            ? `Your request to join ${colName} has been verified and accepted!`
            : `Your college join request was rejected: ${rejectionReason || "Please review and resubmit."}`,
        ]
      );

      // Update / send message in student-college Messenger conversation
      const convQ = await client.query(
        `SELECT c.id FROM conversations c
         JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = $1
         JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = $2
         WHERE c.is_group = false LIMIT 1`,
        [req.user!.userId, stuUser.rows[0].user_id]
      );
      let convId = convQ.rows[0]?.id;
      if (!convId) {
        const nc = await client.query("INSERT INTO conversations (is_group, group_type) VALUES (false, 'direct') RETURNING id");
        convId = nc.rows[0].id;
        await client.query(
          "INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)",
          [convId, req.user!.userId, stuUser.rows[0].user_id]
        );
      }
      await client.query(
        `INSERT INTO messages (conversation_id, sender_user_id, message_type, content)
         VALUES ($1, $2, 'text', $3)`,
        [
          convId,
          req.user!.userId,
          action === "Accept"
            ? `Welcome to ${colName}! Your join request (${jr.enrollment_no}) has been verified and accepted. You now have access to placement opportunities and schedules.`
            : `Your join request to ${colName} was rejected: ${rejectionReason || "Details did not match admission records."}`,
        ]
      );
    }
    await client.query("COMMIT");
    return res.json({ joinRequest: upd.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Student join respond error:", err);
    return res.status(500).json({ error: "Failed to respond to student request" });
  } finally {
    client.release();
  }
});

// PUT /api/college/cv-config (Save Required Student Details, Institutional CV Sections & Uploaded Resume Format)
router.put("/cv-config", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureCollegeCvTemplateColumn();
    const { requiredStudentFields, institutionalCvSections, institutionalCvTemplate } = req.body;

    if (institutionalCvTemplate && typeof institutionalCvTemplate === "object") {
      const dataUrlLen = String(institutionalCvTemplate.dataUrl || "").length;
      if (dataUrlLen > 6_000_000) {
        return res.status(400).json({ error: "Uploaded resume format is too large (max 3 MB file)." });
      }
    }

    const hasTemplateField = institutionalCvTemplate !== undefined;
    const templateJson = hasTemplateField
      ? institutionalCvTemplate
        ? JSON.stringify(institutionalCvTemplate)
        : null
      : undefined;

    const upd = await pool.query(
      hasTemplateField
        ? `UPDATE colleges SET
            required_student_fields = COALESCE($2::jsonb, required_student_fields),
            institutional_cv_sections = COALESCE($3::jsonb, institutional_cv_sections),
            institutional_cv_template = $4::jsonb
           WHERE id = $1 RETURNING required_student_fields, institutional_cv_sections, institutional_cv_template`
        : `UPDATE colleges SET
            required_student_fields = COALESCE($2::jsonb, required_student_fields),
            institutional_cv_sections = COALESCE($3::jsonb, institutional_cv_sections)
           WHERE id = $1 RETURNING required_student_fields, institutional_cv_sections, institutional_cv_template`,
      hasTemplateField
        ? [
            req.user!.collegeId,
            requiredStudentFields ? JSON.stringify(requiredStudentFields) : null,
            institutionalCvSections ? JSON.stringify(institutionalCvSections) : null,
            templateJson ?? null,
          ]
        : [
            req.user!.collegeId,
            requiredStudentFields ? JSON.stringify(requiredStudentFields) : null,
            institutionalCvSections ? JSON.stringify(institutionalCvSections) : null,
          ]
    );
    metric("college.cv_config_saved", 1, {
      has_template: upd.rows[0]?.institutional_cv_template ? "true" : "false",
    });
    return res.json(upd.rows[0]);
  } catch (err) {
    console.error("CV config error:", err);
    return res.status(500).json({ error: "Failed to save student CV configuration" });
  }
});

// GET /api/college/companies (Company Management + Requests + Hiring Overview + Publishable Tests & Interview Schedule)
router.get("/companies", async (req: AuthedRequest, res: Response) => {
  try {
    await ensurePlacementRequestPublishColumns();
    const collegeId = req.user!.collegeId!;

    const requestsRes = await pool.query(
      `SELECT pr.*, comp.company_name, comp.short_code, comp.industry, comp.city, comp.website,
              comp.official_email, comp.rep_name, comp.rep_designation
       FROM placement_requests pr
       JOIN companies comp ON comp.id = pr.company_id
       WHERE pr.college_id = $1 AND pr.status != 'Draft'
       ORDER BY CASE WHEN pr.status = 'Pending' THEN 0 ELSE 1 END, pr.request_date DESC, pr.id DESC`,
      [collegeId]
    );

    const overviewRes = await pool.query(
      `SELECT comp.id AS company_id, comp.company_name, comp.short_code, comp.industry, comp.city,
              COUNT(a.id)::int AS applied,
              COUNT(*) FILTER (WHERE a.status = 'Shortlisted')::int AS shortlisted,
              COUNT(*) FILTER (WHERE a.status = 'Rejected')::int AS rejected,
              COUNT(*) FILTER (WHERE a.status = 'Hired')::int AS selected
       FROM companies comp
       JOIN placement_requests pr ON pr.company_id = comp.id AND pr.college_id = $1 AND pr.status = 'Accepted'
       LEFT JOIN applications a ON a.company_id = comp.id AND a.college_id = $1
       GROUP BY comp.id, comp.company_name, comp.short_code, comp.industry, comp.city
       ORDER BY applied DESC, comp.company_name ASC`,
      [collegeId]
    );

    const schedulesRes = await pool.query(
      `SELECT i.*, comp.company_name, comp.short_code
       FROM interviews i
       JOIN companies comp ON comp.id = i.company_id
       WHERE i.college_id = $1
       ORDER BY i.scheduled_date ASC, i.id ASC`,
      [collegeId]
    );

    const studentReqCountRes = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM college_join_requests WHERE college_id = $1 AND status = 'Pending'",
      [collegeId]
    );

    const requests = requestsRes.rows;
    const distinctCompanyIds = new Set(requests.map((r) => r.company_id));
    const kpis = {
      totalCompanies: distinctCompanyIds.size,
      pendingRequests: requests.filter((r) => r.status === "Pending").length,
      acceptedCompanies: requests.filter((r) => r.status === "Accepted").length,
      rejectedRequests: requests.filter((r) => r.status === "Rejected").length,
      pendingStudentRequests: studentReqCountRes.rows[0]?.cnt || 0,
    };

    return res.json({
      kpis,
      placementRequests: requests,
      hiringOverview: overviewRes.rows,
      schedules: schedulesRes.rows,
    });
  } catch (err) {
    console.error("College companies error:", err);
    return res.status(500).json({ error: "Failed to load company management data" });
  }
});

// GET /api/college/requests (Unified Incoming Requests: Both Students & Companies)
router.get("/requests", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;

    const [stuReqRes, compReqRes] = await Promise.all([
      pool.query(
        `SELECT cjr.*, s.email AS student_email, s.mobile AS student_mobile, s.cgpa
         FROM college_join_requests cjr
         JOIN students s ON s.id = cjr.student_id
         WHERE cjr.college_id = $1
         ORDER BY CASE WHEN cjr.status = 'Pending' THEN 0 ELSE 1 END, cjr.created_at DESC`,
        [collegeId]
      ),
      pool.query(
        `SELECT pr.*, comp.company_name, comp.short_code, comp.industry, comp.city, comp.website,
                comp.official_email, comp.rep_name, comp.rep_designation
         FROM placement_requests pr
         JOIN companies comp ON comp.id = pr.company_id
         WHERE pr.college_id = $1 AND pr.status != 'Draft'
         ORDER BY CASE WHEN pr.status = 'Pending' THEN 0 ELSE 1 END, pr.request_date DESC, pr.id DESC`,
        [collegeId]
      ),
    ]);

    const studentRequests = stuReqRes.rows;
    const companyRequests = compReqRes.rows;
    const pendingStudents = studentRequests.filter((r) => r.status === "Pending").length;
    const pendingCompanies = companyRequests.filter((r) => r.status === "Pending").length;

    return res.json({
      studentRequests,
      companyRequests,
      counts: {
        totalPending: pendingStudents + pendingCompanies,
        pendingStudents,
        pendingCompanies,
        totalAccepted:
          studentRequests.filter((r) => r.status === "Accepted").length +
          companyRequests.filter((r) => r.status === "Accepted").length,
      },
    });
  } catch (err) {
    console.error("College unified requests error:", err);
    return res.status(500).json({ error: "Failed to load incoming requests" });
  }
});

// POST /api/college/placement-requests/:id/respond
router.post("/placement-requests/:id/respond", async (req: AuthedRequest, res: Response) => {
  try {
    await ensurePlacementRequestPublishColumns();
    const reqId = Number(req.params.id);
    const { action, rejectionReason } = req.body as { action: "Accept" | "Reject"; rejectionReason?: string };
    const collegeId = req.user!.collegeId!;
    const status = action === "Accept" ? "Accepted" : "Rejected";
    const reasonText =
      action === "Reject"
        ? (typeof rejectionReason === "string" && rejectionReason.trim()
            ? rejectionReason.trim()
            : "Declined by placement cell")
        : null;

    const upd = await pool.query(
      `UPDATE placement_requests
       SET status = $1, rejection_reason = $2
       WHERE id = $3 AND college_id = $4 RETURNING *`,
      [status, reasonText, reqId, collegeId]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Placement request not found" });
    const pr = upd.rows[0];

    const comp = await pool.query("SELECT user_id FROM companies WHERE id = $1", [pr.company_id]);
    const col = await pool.query("SELECT college_name FROM colleges WHERE id = $1", [collegeId]);
    const colName = col.rows[0]?.college_name || "College";
    if (comp.rows[0]) {
      const compUserId = comp.rows[0].user_id;
      const reasonSuffix = action === "Reject" && reasonText ? ` Reason: ${reasonText}` : "";
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, category, link_url)
         VALUES ($1, $2, $3, 'request', '/company/colleges')`,
        [
          compUserId,
          `Placement Request ${status}`,
          `${colName} ${status.toLowerCase()} your placement request for ${pr.job_title}.${reasonSuffix}`,
        ]
      );

      // Post decision message into direct Company <-> College Messenger thread
      const convQ = await pool.query(
        `SELECT c.id FROM conversations c
         JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = $1
         JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = $2
         WHERE c.is_group = false LIMIT 1`,
        [req.user!.userId, compUserId]
      );
      if (convQ.rows[0]) {
        await pool.query(
          `INSERT INTO messages (conversation_id, sender_user_id, message_type, content)
           VALUES ($1, $2, 'text', $3)`,
          [
            convQ.rows[0].id,
            req.user!.userId,
            `Placement Request for "${pr.job_title}" (${pr.package_ctc}) has been ${status} by ${colName}.${reasonSuffix}`,
          ]
        );
      }
    }

    return res.json({ placementRequest: pr });
  } catch (err) {
    console.error("Placement request respond error:", err);
    return res.status(500).json({ error: "Failed to respond to placement request" });
  }
});

// POST /api/college/placement-requests/:id/publish
router.post("/placement-requests/:id/publish", async (req: AuthedRequest, res: Response) => {
  try {
    await ensurePlacementRequestPublishColumns();
    const reqId = Number(req.params.id);
    const collegeId = req.user!.collegeId!;
    const { published, audience } = req.body as { published?: boolean; audience?: string };
    const nextPublished = published !== false;

    const existing = await pool.query(
      `SELECT pr.*, comp.company_name
       FROM placement_requests pr
       JOIN companies comp ON comp.id = pr.company_id
       WHERE pr.id = $1 AND pr.college_id = $2`,
      [reqId, collegeId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Placement request not found" });
    }
    const pr = existing.rows[0];
    if (pr.status !== "Accepted") {
      return res.status(400).json({ error: "Only accepted placement requests can be published to students" });
    }

    const upd = await pool.query(
      `UPDATE placement_requests
       SET published_to_students = $1,
           published_audience = COALESCE($2, published_audience),
           published_at = CASE WHEN $1 THEN NOW() ELSE NULL END
       WHERE id = $3 AND college_id = $4 RETURNING *`,
      [nextPublished, audience || "All Eligible Students", reqId, collegeId]
    );

    if (nextPublished) {
      const studentsRes = await pool.query(
        "SELECT user_id FROM students WHERE college_id = $1 AND user_id IS NOT NULL",
        [collegeId]
      );
      for (const s of studentsRes.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, $2, $3, 'job', '/student/college')`,
          [
            s.user_id,
            `New Opportunity: ${pr.company_name}`,
            `${pr.company_name} — ${pr.job_title} (${pr.package_ctc}) has been published to students.`,
          ]
        );
      }
    }

    return res.json({ placementRequest: upd.rows[0] });
  } catch (err) {
    console.error("Placement request publish error:", err);
    return res.status(500).json({ error: "Failed to publish placement request" });
  }
});

// GET /api/college/companies/:companyId/pipeline (Student pipeline - NO 4-tab bar per college.pdf Page 6!)
router.get("/companies/:companyId/pipeline", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const companyId = Number(req.params.companyId);

    const compRes = await pool.query("SELECT * FROM companies WHERE id = $1", [companyId]);
    if (compRes.rows.length === 0) return res.status(404).json({ error: "Company not found" });

    const appsRes = await pool.query(
      `SELECT a.*, s.full_name AS student_name, s.enrollment_no, s.department_code, s.cgpa, s.email
       FROM applications a
       JOIN students s ON s.id = a.student_id
       WHERE a.college_id = $1 AND a.company_id = $2
       ORDER BY a.id ASC`,
      [collegeId, companyId]
    );

    return res.json({
      company: compRes.rows[0],
      students: appsRes.rows,
    });
  } catch (err) {
    console.error("Company pipeline error:", err);
    return res.status(500).json({ error: "Failed to load company student pipeline" });
  }
});

// POST /api/college/schedules/:id/publish (Option to publish Tests & Interview Schedule to students!)
router.post("/schedules/:id/publish", async (req: AuthedRequest, res: Response) => {
  try {
    const scheduleId = Number(req.params.id);
    const collegeId = req.user!.collegeId!;
    const { published, audience } = req.body as { published?: boolean; audience?: string };

    const upd = await pool.query(
      `UPDATE interviews
       SET published_to_students = COALESCE($3, NOT published_to_students),
           published_audience = COALESCE($4, published_audience),
           published_at = NOW()
       WHERE id = $1 AND college_id = $2 RETURNING *`,
      [scheduleId, collegeId, published !== undefined ? published : null, audience || null]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Schedule entry not found" });
    const row = upd.rows[0];

    if (row.published_to_students) {
      const stuUsers = await pool.query("SELECT user_id FROM students WHERE college_id = $1", [collegeId]);
      for (const su of stuUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'Test & Interview Schedule Published', $2, 'schedule', '/student/applications')`,
          [su.user_id, `${row.round_title} (${row.role_title || "Placement"}) scheduled on ${row.scheduled_date} at ${row.start_time}.`]
        );
      }
    }

    return res.json({ schedule: row });
  } catch (err) {
    console.error("Publish schedule error:", err);
    return res.status(500).json({ error: "Failed to publish schedule" });
  }
});

// GET /api/college/reports (NO Placement Drive filter, NO Drive Report / Placement Summary tabs per Page 8!)
router.get("/reports", async (req: AuthedRequest, res: Response) => {
  try {
    const collegeId = req.user!.collegeId!;
    const { department } = req.query as { department?: string };

    const deptRes = await pool.query("SELECT * FROM departments WHERE college_id = $1 ORDER BY id ASC", [collegeId]);
    const studentsRes = await pool.query(
      `SELECT s.*,
              COALESCE((SELECT a.status FROM applications a WHERE a.student_id = s.id ORDER BY a.updated_at DESC LIMIT 1), 'Unplaced') AS latest_status,
              (SELECT comp.company_name FROM applications a JOIN companies comp ON comp.id = a.company_id WHERE a.student_id = s.id AND a.status = 'Hired' LIMIT 1) AS placed_company,
              (SELECT a.offer_package FROM applications a WHERE a.student_id = s.id AND a.status = 'Hired' LIMIT 1) AS offer_package
       FROM students s
       WHERE s.college_id = $1 ${department && department !== "All Departments" ? "AND s.department_code = $2" : ""}`,
      department && department !== "All Departments" ? [collegeId, department] : [collegeId]
    );

    const companiesRes = await pool.query(
      `SELECT comp.id, comp.company_name, comp.industry,
              COUNT(a.id)::int AS total_applications,
              COUNT(*) FILTER (WHERE a.status = 'Shortlisted')::int AS shortlisted,
              COUNT(*) FILTER (WHERE a.status = 'Hired')::int AS selected,
              COUNT(*) FILTER (WHERE a.status = 'Rejected')::int AS rejected,
              MAX(pr.package_ctc) AS package_range
       FROM companies comp
       JOIN placement_requests pr ON pr.company_id = comp.id AND pr.college_id = $1 AND pr.status = 'Accepted'
       LEFT JOIN applications a ON a.company_id = comp.id AND a.college_id = $1
       GROUP BY comp.id, comp.company_name, comp.industry
       ORDER BY selected DESC, total_applications DESC`,
      [collegeId]
    );

    const parseLpa = (val: any): number | null => {
      const m = String(val || "").match(/(\d+(?:\.\d+)?)/);
      return m ? Number(m[1]) : null;
    };

    const students = studentsRes.rows;
    const totalStudents = students.length;
    const placedStudents = students.filter((s) => s.latest_status === "Hired").length;
    const placementRate = totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

    const allPlacedPkgs = students
      .filter((s) => s.latest_status === "Hired")
      .map((s) => parseLpa(s.offer_package))
      .filter((v): v is number => v !== null);

    const departmentReport = deptRes.rows.map((d) => {
      const deptStus = students.filter((s) => s.department_code === d.code);
      const placed = deptStus.filter((s) => s.latest_status === "Hired").length;
      const total = deptStus.length || d.total_students || 0;
      const unplaced = Math.max(total - placed, 0);
      const rate = total > 0 ? Number(((placed / total) * 100).toFixed(1)) : 0;
      const deptPkgs = deptStus
        .filter((s) => s.latest_status === "Hired")
        .map((s) => parseLpa(s.offer_package))
        .filter((v): v is number => v !== null);
      const deptAvg = deptPkgs.length > 0 ? `₹${(deptPkgs.reduce((a, b) => a + b, 0) / deptPkgs.length).toFixed(1)} LPA` : "–";
      const deptHigh = deptPkgs.length > 0 ? `₹${Math.max(...deptPkgs).toFixed(1)} LPA` : "–";
      return {
        id: d.id,
        department: `${d.name} (${d.code})`,
        code: d.code,
        totalStudents: total,
        placed,
        unplaced,
        placementRate: rate,
        avgPackage: deptAvg,
        highestPackage: deptHigh,
      };
    });

    const highestPkgStr = allPlacedPkgs.length > 0 ? `₹${Math.max(...allPlacedPkgs).toFixed(1)} LPA` : "–";
    const averagePkgStr =
      allPlacedPkgs.length > 0
        ? `₹${(allPlacedPkgs.reduce((a, b) => a + b, 0) / allPlacedPkgs.length).toFixed(1)} LPA`
        : "–";
    const lowestPkgStr = allPlacedPkgs.length > 0 ? `₹${Math.min(...allPlacedPkgs).toFixed(1)} LPA` : "–";

    return res.json({
      kpis: {
        totalStudents,
        studentsPlaced: placedStudents,
        placementRate,
        companiesVisited: companiesRes.rows.length,
        totalOffers: placedStudents,
      },
      salaryAnalysis: {
        highestPackage: highestPkgStr,
        averagePackage: averagePkgStr,
        lowestPackage: lowestPkgStr,
      },
      placementTrend: [{ year: "Current", rate: placementRate }],
      departmentReport,
      studentReport: students,
      companyReport: companiesRes.rows,
    });
  } catch (err) {
    console.error("College reports error:", err);
    return res.status(500).json({ error: "Failed to load college reports" });
  }
});

// PUT /api/college/settings
router.put("/settings", async (req: AuthedRequest, res: Response) => {
  try {
    const { notificationSettings, meetingSettings } = req.body;
    const upd = await pool.query(
      `UPDATE colleges SET
        notification_settings = COALESCE($2::jsonb, notification_settings),
        meeting_settings = COALESCE($3::jsonb, meeting_settings)
       WHERE id = $1 RETURNING notification_settings, meeting_settings`,
      [
        req.user!.collegeId,
        notificationSettings ? JSON.stringify(notificationSettings) : null,
        meetingSettings ? JSON.stringify(meetingSettings) : null,
      ]
    );
    return res.json(upd.rows[0]);
  } catch (err) {
    console.error("College settings error:", err);
    return res.status(500).json({ error: "Failed to save college settings" });
  }
});

export default router;
