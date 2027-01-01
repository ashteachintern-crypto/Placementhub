import { Router, Response } from "express";
import { metric } from "@vercel/functions";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("company"));

let interviewPipelineSchemaPromise: Promise<void> | null = null;
async function ensureInterviewPipelineSchema() {
  if (!interviewPipelineSchemaPromise) {
    interviewPipelineSchemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS interview_drives (
          id SERIAL PRIMARY KEY,
          company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
          placement_request_id INTEGER REFERENCES placement_requests(id) ON DELETE SET NULL,
          title VARCHAR(255) NOT NULL,
          role_title VARCHAR(255) NOT NULL,
          batch_year VARCHAR(60) NOT NULL DEFAULT '2026 Batch',
          description TEXT DEFAULT '',
          location VARCHAR(255) DEFAULT '',
          package_ctc VARCHAR(100) DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS interview_rounds (
          id SERIAL PRIMARY KEY,
          drive_id INTEGER NOT NULL REFERENCES interview_drives(id) ON DELETE CASCADE,
          company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
          round_order INTEGER NOT NULL DEFAULT 1,
          title VARCHAR(255) NOT NULL,
          status VARCHAR(40) NOT NULL DEFAULT 'Upcoming',
          mode VARCHAR(40) NOT NULL DEFAULT 'Online',
          scheduled_date VARCHAR(40),
          scheduled_time VARCHAR(40),
          duration VARCHAR(40) DEFAULT '60 Minutes',
          venue_location TEXT,
          meeting_id INTEGER REFERENCES meetings(id) ON DELETE SET NULL,
          notes TEXT DEFAULT '',
          is_published BOOLEAN NOT NULL DEFAULT FALSE,
          published_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS interview_round_candidates (
          id SERIAL PRIMARY KEY,
          round_id INTEGER NOT NULL REFERENCES interview_rounds(id) ON DELETE CASCADE,
          drive_id INTEGER NOT NULL REFERENCES interview_drives(id) ON DELETE CASCADE,
          company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          marks VARCHAR(40),
          status VARCHAR(40) NOT NULL DEFAULT 'In Review',
          remarks TEXT,
          is_draft BOOLEAN NOT NULL DEFAULT FALSE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (round_id, student_id)
        )
      `);
    })().catch((err) => {
      interviewPipelineSchemaPromise = null;
      throw err;
    });
  }
  return interviewPipelineSchemaPromise;
}

let talentSchemaPromise: Promise<void> | null = null;
async function ensureTalentDecisionSchema() {
  if (!talentSchemaPromise) {
    talentSchemaPromise = (async () => {
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS status VARCHAR(40) NOT NULL DEFAULT 'Shortlisted'`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS next_round_name VARCHAR(150)`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS round_mode VARCHAR(40)`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS scheduled_date VARCHAR(40)`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS scheduled_time VARCHAR(40)`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS duration VARCHAR(40)`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS venue_location TEXT`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS instructions TEXT`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ`);
      await pool.query(`ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
    })().catch((err) => {
      talentSchemaPromise = null;
      throw err;
    });
  }
  return talentSchemaPromise;
}

let companyLogoColPromise: Promise<void> | null = null;
async function ensureCompanyLogoColumn() {
  if (!companyLogoColPromise) {
    companyLogoColPromise = (async () => {
      await pool.query(`ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo_url TEXT`);
    })().catch((err) => {
      companyLogoColPromise = null;
      throw err;
    });
  }
  return companyLogoColPromise;
}

// GET /api/company/profile
router.get("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureCompanyLogoColumn();
    const q = await pool.query("SELECT * FROM companies WHERE id = $1", [req.user!.companyId]);
    return res.json({ company: q.rows[0] || null });
  } catch (err) {
    console.error("Company profile get error:", err);
    return res.status(500).json({ error: "Failed to load company profile" });
  }
});

// PUT /api/company/profile
router.put("/profile", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureCompanyLogoColumn();
    const {
      companyName,
      businessType,
      industry,
      website,
      officialEmail,
      contactNumber,
      officeAddress,
      city,
      state,
      pincode,
      repName,
      repDesignation,
      repMobile,
      repEmail,
      logoUrl,
    } = req.body;

    if (typeof logoUrl === "string" && logoUrl.length > 2_000_000) {
      return res.status(400).json({ error: "Profile photo is too large (max ~1.5 MB encoded)." });
    }
    const hasLogoUpdate = logoUrl !== undefined;

    const upd = await pool.query(
      `UPDATE companies SET
        company_name = COALESCE($2, company_name),
        business_type = COALESCE($3, business_type),
        industry = COALESCE($4, industry),
        website = COALESCE($5, website),
        official_email = COALESCE($6, official_email),
        contact_number = COALESCE($7, contact_number),
        office_address = COALESCE($8, office_address),
        city = COALESCE($9, city),
        state = COALESCE($10, state),
        pincode = COALESCE($11, pincode),
        rep_name = COALESCE($12, rep_name),
        rep_designation = COALESCE($13, rep_designation),
        rep_mobile = COALESCE($14, rep_mobile),
        rep_email = COALESCE($15, rep_email),
        logo_url = CASE WHEN $16::boolean THEN $17 ELSE logo_url END
       WHERE id = $1 RETURNING *`,
      [
        req.user!.companyId,
        companyName,
        businessType,
        industry,
        website,
        officialEmail,
        contactNumber,
        officeAddress,
        city,
        state,
        pincode,
        repName,
        repDesignation,
        repMobile,
        repEmail,
        hasLogoUpdate,
        hasLogoUpdate ? logoUrl || null : null,
      ]
    );
    return res.json({ company: upd.rows[0] });
  } catch (err) {
    console.error("Company profile update error:", err);
    return res.status(500).json({ error: "Failed to update company profile" });
  }
});

// GET /api/company/colleges
router.get("/colleges", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const q = await pool.query(
      `SELECT col.*,
              (SELECT COUNT(*)::int FROM departments d WHERE d.college_id = col.id) AS department_count,
              pr.id AS request_id,
              pr.status AS request_status,
              pr.job_title AS request_job_title,
              pr.package_ctc AS request_package,
              pr.request_date
       FROM colleges col
       LEFT JOIN LATERAL (
         SELECT * FROM placement_requests r
         WHERE r.college_id = col.id AND r.company_id = $1
         ORDER BY r.id DESC LIMIT 1
       ) pr ON true
       ORDER BY col.id ASC`,
      [companyId]
    );
    const colleges = q.rows;
    const allRequests = await pool.query(
      `SELECT pr.*, col.college_name, col.college_code, col.city, col.state
       FROM placement_requests pr
       JOIN colleges col ON col.id = pr.college_id
       WHERE pr.company_id = $1
       ORDER BY pr.id DESC`,
      [companyId]
    );
    const counts = {
      total: colleges.length,
      requested: colleges.filter((c) => c.request_status === "Pending").length,
      accepted: colleges.filter((c) => c.request_status === "Accepted").length,
      rejected: colleges.filter((c) => c.request_status === "Rejected").length,
    };
    return res.json({ colleges, counts, requests: allRequests.rows });
  } catch (err) {
    console.error("Company colleges error:", err);
    return res.status(500).json({ error: "Failed to load colleges" });
  }
});

// POST /api/company/placement-requests (Send to one, many, or all colleges; posts to Messenger automatically when Pending!)
router.post("/placement-requests", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const companyId = req.user!.companyId!;
    const senderUserId = req.user!.userId;
    const {
      collegeId,
      collegeIds,
      sendToAll,
      jobTitle,
      jobType,
      numOpenings,
      hiringMode,
      jobDescription,
      packageCtc,
      employmentType,
      eligibleBranches,
      minQualifications,
      passingYears,
      minCgpa,
      requiredSkills,
      applicationStartDate,
      applicationEndDate,
      tentativeHiringDates,
      selectionRounds,
      isDraft,
    } = req.body;

    let targetIds: number[] = [];
    if (sendToAll) {
      const allCols = await client.query("SELECT id FROM colleges ORDER BY id ASC");
      targetIds = allCols.rows.map((r) => Number(r.id));
    } else {
      const rawIds = [
        ...(Array.isArray(collegeIds) ? collegeIds : []),
        ...(collegeId ? [collegeId] : []),
      ];
      targetIds = Array.from(new Set(rawIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)));
    }

    if (targetIds.length === 0 || !String(jobTitle || "").trim() || !String(packageCtc || "").trim()) {
      return res.status(400).json({ error: "Select at least one college and fill Job Title and Package (CTC)" });
    }

    if (!isDraft && !String(jobDescription || "").trim()) {
      return res.status(400).json({ error: "Job Description (JD) is required before sending the placement request" });
    }

    const numericMatch = String(packageCtc).match(/(\d+(?:\.\d+)?)/);
    const numericLpa = numericMatch ? Number(numericMatch[1]) : 6.0;
    const status = isDraft ? "Draft" : "Pending";

    const compRes = await client.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";

    await client.query("BEGIN");
    const createdRequests: any[] = [];

    for (const targetCollegeId of targetIds) {
      const prRes = await client.query(
        `INSERT INTO placement_requests (
          company_id, college_id, job_title, job_type, num_openings, hiring_mode,
          job_description, package_ctc, package_numeric_lpa, employment_type,
          eligible_branches, min_qualifications, passing_years, min_cgpa, required_skills,
          application_start_date, application_end_date, tentative_hiring_dates, selection_rounds, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING *`,
        [
          companyId,
          targetCollegeId,
          jobTitle,
          jobType || "Full-Time",
          Number(numOpenings) || 10,
          hiringMode || "On-Campus & Online",
          String(jobDescription || "").trim(),
          packageCtc,
          numericLpa,
          employmentType || "Permanent",
          eligibleBranches || ["CSE", "IT", "ECE"],
          minQualifications || "B.Tech, B.E., MCA",
          passingYears || [2026],
          Number(minCgpa) || 6.0,
          requiredSkills || [],
          applicationStartDate || null,
          applicationEndDate || null,
          tentativeHiringDates || "",
          selectionRounds || ["Online Test", "Technical", "HR"],
          status,
        ]
      );
      const pr = prRes.rows[0];
      createdRequests.push(pr);

      // If submitted (not Draft), post Placement Request card to Messenger & notify each College!
      if (status === "Pending") {
        const colUser = await client.query("SELECT user_id, college_name FROM colleges WHERE id = $1", [targetCollegeId]);
        const colUserId = colUser.rows[0]?.user_id;

        if (colUserId) {
          const convQ = await client.query(
            `SELECT c.id FROM conversations c
             JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = $1
             JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = $2
             WHERE c.is_group = false LIMIT 1`,
            [senderUserId, colUserId]
          );
          let convId: number;
          if (convQ.rows.length > 0) {
            convId = convQ.rows[0].id;
          } else {
            const newConv = await client.query(
              `INSERT INTO conversations (is_group, group_type) VALUES (false, 'direct') RETURNING id`
            );
            convId = newConv.rows[0].id;
            await client.query(
              `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)`,
              [convId, senderUserId, colUserId]
            );
          }

          await client.query(
            `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_placement_request_id)
             VALUES ($1, $2, 'placement_request', $3, $4)`,
            [convId, senderUserId, `Sent a Placement Request for ${jobTitle} (${packageCtc})`, pr.id]
          );

          await client.query(
            `INSERT INTO notifications (user_id, title, message, category, link_url)
             VALUES ($1, 'New Placement Request', $2, 'request', '/college/companies')`,
            [colUserId, `${compName} sent a placement request for ${jobTitle} (${packageCtc}).`]
          );
        }
      }
    }

    await client.query("COMMIT");
    return res.status(201).json({
      count: createdRequests.length,
      placementRequests: createdRequests,
      placementRequest: createdRequests[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Create placement request error:", err);
    return res.status(500).json({ error: "Failed to submit placement request" });
  } finally {
    client.release();
  }
});

// GET /api/company/applications
router.get("/applications", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const appsRes = await pool.query(
      `SELECT a.*, s.full_name AS student_name, s.enrollment_no AS roll_no,
              s.department_code AS branch, s.cgpa, s.email, s.mobile, s.skills, s.cv_data,
              col.college_name
       FROM applications a
       JOIN students s ON s.id = a.student_id
       JOIN colleges col ON col.id = a.college_id
       WHERE a.company_id = $1
       ORDER BY a.applied_on DESC, a.id DESC`,
      [companyId]
    );
    const apps = appsRes.rows;
    const kpis = {
      total: apps.length,
      shortlisted: apps.filter((a) => a.status === "Shortlisted").length,
      interviewScheduled: apps.filter((a) => a.status === "Interview Scheduled").length,
      hired: apps.filter((a) => a.status === "Hired").length,
      rejected: apps.filter((a) => a.status === "Rejected").length,
    };
    return res.json({ applications: apps, kpis });
  } catch (err) {
    console.error("Company applications error:", err);
    return res.status(500).json({ error: "Failed to load applications" });
  }
});

// PATCH /api/company/applications/:id
router.patch("/applications/:id", async (req: AuthedRequest, res: Response) => {
  try {
    const { status, offerPackage, notes } = req.body;
    const upd = await pool.query(
      `UPDATE applications
       SET status = COALESCE($3, status),
           offer_package = COALESCE($4, offer_package),
           notes = COALESCE($5, notes),
           updated_at = NOW()
       WHERE id = $1 AND company_id = $2 RETURNING *`,
      [Number(req.params.id), req.user!.companyId, status, offerPackage, notes]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Application not found" });
    return res.json({ application: upd.rows[0] });
  } catch (err) {
    console.error("Update application error:", err);
    return res.status(500).json({ error: "Failed to update application" });
  }
});

// GET /api/company/talent-pool
router.get("/talent-pool", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureTalentDecisionSchema();
    const companyId = req.user!.companyId!;
    const q = await pool.query(
      `SELECT s.*, col.college_name,
              (sh.id IS NOT NULL AND sh.status != 'Applied') AS is_shortlisted,
              sh.status AS shortlist_status,
              sh.next_round_name,
              sh.round_mode,
              sh.scheduled_date,
              sh.scheduled_time,
              sh.duration,
              sh.venue_location,
              sh.instructions,
              sh.is_published,
              app_info.status AS application_status,
              COALESCE(
                sh.status,
                CASE
                  WHEN app_info.status = 'Shortlisted' THEN 'Shortlisted'
                  WHEN app_info.status = 'Interview Scheduled' THEN 'Interview'
                  WHEN app_info.status = 'Hired' THEN 'Selected'
                  WHEN app_info.status = 'Rejected' THEN 'Rejected'
                  ELSE 'Applied'
                END
              ) AS decision_status
       FROM students s
       JOIN colleges col ON col.id = s.college_id
       LEFT JOIN shortlists sh ON sh.company_id = $1 AND sh.student_id = s.id
       LEFT JOIN LATERAL (
         SELECT a.status
         FROM applications a
         WHERE a.company_id = $1 AND a.student_id = s.id
         ORDER BY a.updated_at DESC, a.id DESC
         LIMIT 1
       ) app_info ON true
       WHERE s.college_id IS NOT NULL
       ORDER BY s.cgpa DESC, s.id ASC`,
      [companyId]
    );
    const savedFilters = await pool.query(
      `SELECT * FROM saved_filters WHERE company_id = $1 ORDER BY created_at DESC`,
      [companyId]
    );
    const rows = q.rows;
    const collegesCount = new Set(rows.map((r) => r.college_id)).size;
    const decisionCounts = {
      shortlisted: rows.filter((r) => r.decision_status === "Shortlisted").length,
      selected: rows.filter((r) => r.decision_status === "Selected").length,
      rejected: rows.filter((r) => r.decision_status === "Rejected").length,
      interview: rows.filter((r) => r.decision_status === "Interview").length,
    };
    return res.json({
      candidates: rows,
      savedFilters: savedFilters.rows,
      decisionCounts,
      kpis: {
        totalResumes: rows.length,
        eligibleCandidates: rows.filter((r) => Number(r.cgpa) >= 7.0).length,
        partnerColleges: collegesCount,
        programsCount: new Set(rows.map((r) => r.department_code)).size,
      },
    });
  } catch (err) {
    console.error("Talent pool error:", err);
    return res.status(500).json({ error: "Failed to load talent pool" });
  }
});

// POST /api/company/shortlist
router.post("/shortlist", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureTalentDecisionSchema();
    const companyId = req.user!.companyId!;
    const { studentIds } = req.body as { studentIds: number[] };
    for (const sid of studentIds || []) {
      await pool.query(
        `INSERT INTO shortlists (company_id, student_id, status, updated_at)
         VALUES ($1, $2, 'Shortlisted', NOW())
         ON CONFLICT (company_id, student_id)
         DO UPDATE SET status = 'Shortlisted', updated_at = NOW()`,
        [companyId, sid]
      );
    }
    return res.json({ shortlisted: true, count: (studentIds || []).length });
  } catch (err) {
    console.error("Shortlist error:", err);
    return res.status(500).json({ error: "Failed to shortlist candidates" });
  }
});

// POST /api/company/talent-pool/decision (Shortlist + Schedule Next Round, Select, Reject, Edit Status, Revert)
router.post("/talent-pool/decision", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureTalentDecisionSchema();
    const companyId = req.user!.companyId!;
    const {
      studentIds,
      status,
      nextRoundName,
      mode,
      scheduledDate,
      scheduledTime,
      duration,
      venueLocation,
      instructions,
    } = req.body as {
      studentIds: number[];
      status: "Shortlisted" | "Interview" | "Selected" | "Rejected" | "Applied";
      nextRoundName?: string;
      mode?: string;
      scheduledDate?: string;
      scheduledTime?: string;
      duration?: string;
      venueLocation?: string;
      instructions?: string;
    };

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ error: "Select at least one candidate" });
    }
    const allowed = new Set(["Shortlisted", "Interview", "Selected", "Rejected", "Applied"]);
    if (!allowed.has(status)) {
      return res.status(400).json({ error: "Invalid candidate status" });
    }

    await client.query("BEGIN");
    const compRes = await client.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";

    for (const sid of studentIds) {
      const roundClean = status === "Shortlisted" || status === "Interview" ? nextRoundName || null : null;
      await client.query(
        `INSERT INTO shortlists (
           company_id, student_id, status, next_round_name, round_mode,
           scheduled_date, scheduled_time, duration, venue_location, instructions,
           is_published, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,false,NOW())
         ON CONFLICT (company_id, student_id)
         DO UPDATE SET
           status = EXCLUDED.status,
           next_round_name = COALESCE(EXCLUDED.next_round_name, CASE WHEN EXCLUDED.status IN ('Shortlisted','Interview') THEN shortlists.next_round_name ELSE NULL END),
           round_mode = COALESCE(EXCLUDED.round_mode, shortlists.round_mode),
           scheduled_date = COALESCE(EXCLUDED.scheduled_date, shortlists.scheduled_date),
           scheduled_time = COALESCE(EXCLUDED.scheduled_time, shortlists.scheduled_time),
           duration = COALESCE(EXCLUDED.duration, shortlists.duration),
           venue_location = COALESCE(EXCLUDED.venue_location, shortlists.venue_location),
           instructions = COALESCE(EXCLUDED.instructions, shortlists.instructions),
           is_published = false,
           updated_at = NOW()`,
        [
          companyId,
          sid,
          status,
          roundClean,
          mode || null,
          scheduledDate || null,
          scheduledTime || null,
          duration || null,
          mode === "Offline" ? venueLocation || null : null,
          instructions || null,
        ]
      );

      // When scheduling a Shortlisted / Next Round with date & time, also add to Interview Management
      if ((status === "Shortlisted" || status === "Interview") && scheduledDate && scheduledTime) {
        const stuRes = await client.query(
          `SELECT s.college_id, s.job_preference, col.college_name
           FROM students s
           LEFT JOIN colleges col ON col.id = s.college_id
           WHERE s.id = $1`,
          [sid]
        );
        const stu = stuRes.rows[0];
        if (stu?.college_id) {
          const isOffline = String(mode || "").toLowerCase() === "offline";
          let meetingId: number | null = null;
          if (!isOffline) {
            const mRes = await client.query(
              `INSERT INTO meetings (
                 title, description, organizer_role, organizer_company_id, organizer_name,
                 meeting_type, meeting_date, start_time, end_time, target_colleges,
                 target_departments, participant_count, audience_label, college_status, company_status,
                 published_to_students, room_code
               ) VALUES ($1,$2,'company',$3,$4,'Interview',$5,$6,$7,$8::jsonb,'{"All Departments"}',10,'Shortlisted Candidate','Scheduled','Upcoming',true,$9)
               RETURNING id`,
              [
                `${nextRoundName || "Aptitude Test"} – ${compName}`,
                instructions || "Shortlisted round conducted online via Placement Hub Meet.",
                companyId,
                compName,
                scheduledDate,
                scheduledTime,
                "12:00 PM",
                JSON.stringify([{ collegeId: Number(stu.college_id), collegeName: stu.college_name || "College" }]),
                `tp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              ]
            );
            meetingId = mRes.rows[0].id;
          }

          await client.query(
            `INSERT INTO interviews (
               company_id, college_id, student_id, round_title, interview_type, role_title,
               scheduled_date, start_time, mode, location_or_venue, meeting_id, status, published_to_students
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Scheduled',true)`,
            [
              companyId,
              stu.college_id,
              sid,
              nextRoundName || "Aptitude Test",
              "Selection Round",
              stu.job_preference || "Software Engineer",
              scheduledDate,
              scheduledTime,
              isOffline ? "Offline" : "Online",
              isOffline ? venueLocation || "Campus Venue" : "Built-in Online Meet",
              meetingId,
            ]
          );
        }
      }
    }

    await client.query("COMMIT");
    return res.json({ updated: true, count: studentIds.length, status });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Talent pool decision error:", err);
    return res.status(500).json({ error: "Failed to save candidate decision" });
  } finally {
    client.release();
  }
});

// POST /api/company/talent-pool/draft
router.post("/talent-pool/draft", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureTalentDecisionSchema();
    const companyId = req.user!.companyId!;
    await pool.query(
      `UPDATE shortlists SET is_published = false, updated_at = NOW() WHERE company_id = $1`,
      [companyId]
    );
    return res.json({ savedDraft: true });
  } catch (err) {
    console.error("Save talent pool draft error:", err);
    return res.status(500).json({ error: "Failed to save draft" });
  }
});

// POST /api/company/talent-pool/publish (Confirm & publish decisions to colleges & students)
router.post("/talent-pool/publish", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureTalentDecisionSchema();
    const companyId = req.user!.companyId!;

    await client.query("BEGIN");
    const compRes = await client.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";

    const decRes = await client.query(
      `SELECT sh.*, s.user_id AS student_user_id, s.full_name, s.college_id, col.user_id AS college_user_id
       FROM shortlists sh
       JOIN students s ON s.id = sh.student_id
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE sh.company_id = $1`,
      [companyId]
    );

    const publishedAt = new Date();
    await client.query(
      `UPDATE shortlists SET is_published = true, published_at = $2 WHERE company_id = $1`,
      [companyId, publishedAt]
    );

    const notifiedColleges = new Set<number>();
    let publishedCount = 0;

    for (const row of decRes.rows) {
      if (!["Shortlisted", "Interview", "Selected", "Rejected"].includes(row.status)) continue;
      publishedCount++;

      // Sync existing applications row if student has applied to this company
      const mappedAppStatus =
        row.status === "Selected"
          ? "Hired"
          : row.status === "Interview"
          ? "Interview Scheduled"
          : row.status;
      await client.query(
        `UPDATE applications SET status = $3, updated_at = NOW()
         WHERE company_id = $1 AND student_id = $2`,
        [companyId, row.student_id, mappedAppStatus]
      );

      if (row.student_user_id) {
        const roundNote = row.next_round_name ? ` (${row.next_round_name})` : "";
        const venueNote = row.venue_location ? ` • Venue: ${row.venue_location}` : "";
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, $2, $3, 'application', '/student/applications')`,
          [
            row.student_user_id,
            `${compName} Hiring Decision Published`,
            `Your status is now ${row.status}${roundNote}${venueNote}.`,
          ]
        );
      }

      if (row.college_user_id && !notifiedColleges.has(row.college_user_id)) {
        notifiedColleges.add(row.college_user_id);
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, $2, $3, 'application', '/college/companies')`,
          [
            row.college_user_id,
            `${compName} Published Hiring Results`,
            `${compName} published shortlist, interview, selection & rejection results for your students.`,
          ]
        );
      }
    }

    await client.query("COMMIT");
    return res.json({ published: true, publishedCount });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Publish talent pool error:", err);
    return res.status(500).json({ error: "Failed to publish results" });
  } finally {
    client.release();
  }
});

// POST /api/company/saved-filters
router.post("/saved-filters", async (req: AuthedRequest, res: Response) => {
  try {
    const { filterName, filterPayload } = req.body;
    const ins = await pool.query(
      `INSERT INTO saved_filters (company_id, filter_name, filter_payload)
       VALUES ($1, $2, $3::jsonb) RETURNING *`,
      [req.user!.companyId, filterName || "Custom Filter", JSON.stringify(filterPayload || {})]
    );
    return res.status(201).json({ savedFilter: ins.rows[0] });
  } catch (err) {
    console.error("Save filter error:", err);
    return res.status(500).json({ error: "Failed to save filter" });
  }
});

// GET /api/company/interviews
router.get("/interviews", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const q = await pool.query(
      `SELECT i.*, col.college_name, s.full_name AS student_name, s.enrollment_no
       FROM interviews i
       JOIN colleges col ON col.id = i.college_id
       LEFT JOIN students s ON s.id = i.student_id
       WHERE i.company_id = $1
       ORDER BY i.scheduled_date ASC, i.id DESC`,
      [companyId]
    );
    const rows = q.rows;
    const counts = {
      total: rows.length,
      scheduled: rows.filter((r) => r.status === "Scheduled").length,
      inProgress: rows.filter((r) => r.status === "In Progress").length,
      completed: rows.filter((r) => r.status === "Completed").length,
      cancelled: rows.filter((r) => r.status === "Cancelled").length,
    };
    const comp = await pool.query("SELECT interview_settings FROM companies WHERE id = $1", [companyId]);
    return res.json({
      interviews: rows,
      counts,
      settings: comp.rows[0]?.interview_settings || {},
    });
  } catch (err) {
    console.error("Company interviews error:", err);
    return res.status(500).json({ error: "Failed to load interviews" });
  }
});

// POST /api/company/interviews
router.post("/interviews", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    const companyId = req.user!.companyId!;
    const {
      collegeId,
      studentId,
      roundTitle,
      interviewType,
      roleTitle,
      scheduledDate,
      startTime,
      endTime,
      mode,
      locationOrVenue,
    } = req.body;

    if (!collegeId || !roundTitle || !scheduledDate || !startTime) {
      return res.status(400).json({ error: "College, round title, date, and time are required" });
    }

    await client.query("BEGIN");
    let meetingId: number | null = null;
    if ((mode || "Online") === "Online") {
      const comp = await client.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
      const col = await client.query("SELECT college_name FROM colleges WHERE id = $1", [collegeId]);
      const mRes = await client.query(
        `INSERT INTO meetings (
          title, description, organizer_role, organizer_company_id, organizer_name,
          meeting_type, meeting_date, start_time, end_time, target_colleges,
          target_departments, participant_count, audience_label, college_status, company_status,
          published_to_students, room_code
        ) VALUES ($1,$2,'company',$3,$4,'Interview',$5,$6,$7,$8::jsonb,'{"All Departments"}',10,'Shortlisted Candidate','Scheduled','Upcoming',true,$9)
        RETURNING id`,
        [
          `${roundTitle} – ${roleTitle || "Interview"}`,
          `Built-in interview room for ${roundTitle}`,
          companyId,
          comp.rows[0]?.company_name || "Company",
          scheduledDate,
          startTime,
          endTime || "11:00 AM",
          JSON.stringify([{ collegeId: Number(collegeId), collegeName: col.rows[0]?.college_name || "College" }]),
          `int-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ]
      );
      meetingId = mRes.rows[0].id;
    }

    const ins = await client.query(
      `INSERT INTO interviews (
        company_id, college_id, student_id, round_title, interview_type, role_title,
        scheduled_date, start_time, end_time, mode, location_or_venue, meeting_id, status, published_to_students
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Scheduled',false) RETURNING *`,
      [
        companyId,
        Number(collegeId),
        studentId ? Number(studentId) : null,
        roundTitle,
        interviewType || "Technical",
        roleTitle || "Software Engineer",
        scheduledDate,
        startTime,
        endTime || "11:00 AM",
        mode || "Online",
        locationOrVenue || (mode === "Offline" ? "Campus Seminar Hall" : "Built-in Meeting Room"),
        meetingId,
      ]
    );

    if (studentId) {
      await client.query(
        `UPDATE applications SET status = 'Interview Scheduled', updated_at = NOW()
         WHERE company_id = $1 AND student_id = $2`,
        [companyId, Number(studentId)]
      );
    }

    await client.query("COMMIT");
    return res.status(201).json({ interview: ins.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Create interview error:", err);
    return res.status(500).json({ error: "Failed to schedule interview" });
  } finally {
    client.release();
  }
});

// PATCH /api/company/interviews/:id
router.patch("/interviews/:id", async (req: AuthedRequest, res: Response) => {
  try {
    const { status } = req.body;
    const upd = await pool.query(
      `UPDATE interviews SET status = COALESCE($3, status)
       WHERE id = $1 AND company_id = $2 RETURNING *`,
      [Number(req.params.id), req.user!.companyId, status]
    );
    return res.json({ interview: upd.rows[0] });
  } catch (err) {
    console.error("Update interview error:", err);
    return res.status(500).json({ error: "Failed to update interview" });
  }
});

// GET /api/company/feedback
router.get("/feedback", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;

    // 1. Forms assigned by Colleges to this Company
    const formsQ = await pool.query(
      `SELECT ff.*, col.college_name,
              fr.id AS response_id, fr.answers AS submitted_answers,
              fr.overall_experience, fr.difficulty_rating, fr.submitted_at
       FROM feedback_assignments fa
       JOIN feedback_forms ff ON ff.id = fa.form_id
       JOIN colleges col ON col.id = ff.college_id
       LEFT JOIN feedback_responses fr ON fr.form_id = ff.id AND fr.company_id = fa.company_id
       WHERE fa.company_id = $1 AND ff.status = 'Published'
       ORDER BY ff.created_at DESC`,
      [companyId]
    );

    // 2. Direct feedback sent by this Company to Colleges / Students
    const sentQ = await pool.query(
      `SELECT df.*, col.college_name, stu.full_name AS student_name, stu.enrollment_no
       FROM direct_feedbacks df
       LEFT JOIN colleges col ON col.id = df.target_college_id
       LEFT JOIN students stu ON stu.id = df.target_student_id
       WHERE df.sender_company_id = $1
       ORDER BY df.created_at DESC`,
      [companyId]
    );

    // 3. Student feedback responses submitted about this company
    const q = await pool.query(
      `SELECT ff.id AS form_id, ff.title, ff.form_type, col.college_name,
              fr.overall_experience, fr.difficulty_rating, fr.answers, fr.submitted_at,
              s.full_name AS student_name, s.department_code
       FROM feedback_forms ff
       JOIN colleges col ON col.id = ff.college_id
       JOIN feedback_responses fr ON fr.form_id = ff.id
       JOIN students s ON s.id = fr.student_id
       WHERE ff.company_id = $1 AND fr.responder_type = 'student'
       ORDER BY fr.submitted_at DESC`,
      [companyId]
    );

    // 4. Colleges and Students lists for giving direct feedback
    const colsQ = await pool.query("SELECT id, college_name, college_code FROM colleges ORDER BY college_name ASC");
    const stusQ = await pool.query(
      `SELECT s.id, s.full_name, s.enrollment_no, s.department_code, s.college_id, col.college_name
       FROM students s
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE s.college_id IS NOT NULL
       ORDER BY s.full_name ASC`
    );

    return res.json({
      pendingForms: formsQ.rows.filter((r) => !r.response_id),
      submittedForms: formsQ.rows.filter((r) => Boolean(r.response_id)),
      sentDirectFeedbacks: sentQ.rows,
      responses: q.rows,
      colleges: colsQ.rows,
      students: stusQ.rows,
    });
  } catch (err) {
    console.error("Company feedback error:", err);
    return res.status(500).json({ error: "Failed to load company feedback" });
  }
});

// POST /api/company/feedback/:formId/submit
router.post("/feedback/:formId/submit", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const formId = Number(req.params.formId);
    const { answers } = req.body as { answers: Record<string, any> };
    const overallExp = answers?.q1 || Object.values(answers || {}).find((v) => typeof v === "string") || "Good";
    const diffRating = Number(answers?.q3 || 4);

    const ins = await pool.query(
      `INSERT INTO feedback_responses (form_id, company_id, responder_type, answers, overall_experience, difficulty_rating)
       VALUES ($1, $2, 'company', $3::jsonb, $4, $5)
       ON CONFLICT (form_id, company_id) WHERE company_id IS NOT NULL
       DO UPDATE SET answers = $3::jsonb, overall_experience = $4, difficulty_rating = $5, submitted_at = NOW()
       RETURNING *`,
      [formId, companyId, JSON.stringify(answers || {}), String(overallExp), Number.isNaN(diffRating) ? 4 : diffRating]
    );
    return res.status(201).json({ response: ins.rows[0] });
  } catch (err) {
    console.error("Company form submit error:", err);
    return res.status(500).json({ error: "Failed to submit feedback form" });
  }
});

// POST /api/company/feedback/direct (Company gives feedback to College, Student, or Both!)
router.post("/feedback/direct", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const { targetScope, targetCollegeId, targetStudentId, category, rating, overallExperience, comments, areas } =
      req.body;

    if (!comments || !targetCollegeId) {
      return res.status(400).json({ error: "Target college and feedback comments are required" });
    }
    const scope = ["college", "student", "both"].includes(targetScope) ? targetScope : "college";

    const ins = await pool.query(
      `INSERT INTO direct_feedbacks (
        sender_role, sender_company_id, target_scope, target_college_id,
        target_student_id, category, rating, overall_experience, comments, areas
      ) VALUES ('company', $1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        companyId,
        scope,
        Number(targetCollegeId),
        targetStudentId ? Number(targetStudentId) : null,
        category || "Interview & Candidate Feedback",
        Number(rating) || 5,
        overallExperience || "Excellent",
        comments,
        areas || [],
      ]
    );

    const compRes = await pool.query("SELECT company_name FROM companies WHERE id = $1", [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";

    if (scope === "college" || scope === "both") {
      const colUser = await pool.query("SELECT user_id FROM colleges WHERE id = $1", [Number(targetCollegeId)]);
      if (colUser.rows[0]) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'New Company Feedback Received', $2, 'feedback', '/college/feedback')`,
          [colUser.rows[0].user_id, `${compName} submitted feedback for your college.`]
        );
      }
    }
    if ((scope === "student" || scope === "both") && targetStudentId) {
      const stuUser = await pool.query("SELECT user_id FROM students WHERE id = $1", [Number(targetStudentId)]);
      if (stuUser.rows[0]) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'New Feedback from Company', $2, 'feedback', '/student/feedback')`,
          [stuUser.rows[0].user_id, `${compName} shared feedback on your interview/performance.`]
        );
      }
    }

    return res.status(201).json({ directFeedback: ins.rows[0] });
  } catch (err) {
    console.error("Company direct feedback error:", err);
    return res.status(500).json({ error: "Failed to submit feedback" });
  }
});

// GET /api/company/reports
router.get("/reports", async (req: AuthedRequest, res: Response) => {
  try {
    const companyId = req.user!.companyId!;
    const { college, role, program } = req.query as {
      college?: string;
      role?: string;
      program?: string;
    };

    const allAppsRes = await pool.query(
      `SELECT a.*, col.college_name, s.department_code, pr.package_ctc, pr.package_numeric_lpa
       FROM applications a
       JOIN colleges col ON col.id = a.college_id
       JOIN students s ON s.id = a.student_id
       LEFT JOIN placement_requests pr ON pr.id = a.placement_request_id
       WHERE a.company_id = $1`,
      [companyId]
    );
    const intsRes = await pool.query(
      `SELECT i.*, col.college_name
       FROM interviews i
       LEFT JOIN colleges col ON col.id = i.college_id
       WHERE i.company_id = $1`,
      [companyId]
    );

    const allApps = allAppsRes.rows;
    const filterOptions = {
      colleges: Array.from(new Set(allApps.map((a) => a.college_name).filter(Boolean))),
      roles: Array.from(new Set(allApps.map((a) => a.role_applied).filter(Boolean))),
      programs: Array.from(new Set(allApps.map((a) => a.department_code).filter(Boolean))),
    };

    const apps = allApps.filter((a) => {
      if (college && college !== "All Colleges" && a.college_name !== college) return false;
      if (role && role !== "All Roles" && a.role_applied !== role) return false;
      if (program && program !== "All Programs" && a.department_code !== program) return false;
      return true;
    });

    const filteredInts = intsRes.rows.filter((i) => {
      if (college && college !== "All Colleges" && i.college_name !== college) return false;
      if (role && role !== "All Roles" && i.role_title && i.role_title !== role) return false;
      return true;
    });

    const deptLabelMap: Record<string, string> = {
      CSE: "Computer Science & Engineering (CSE)",
      IT: "Information Technology (IT)",
      ECE: "Electronics & Communication (ECE)",
      ME: "Mechanical Engineering (ME)",
      CE: "Civil Engineering (CE)",
      Finance: "Finance & Management",
    };

    const parseLpa = (str: any): number | null => {
      const m = String(str || "").match(/(\d+(?:\.\d+)?)/);
      return m ? Number(m[1]) : null;
    };

    const byCollegeMap = new Map<string, { college: string; applications: number; shortlisted: number; selected: number }>();
    const byDeptMap = new Map<string, { code: string; department: string; applications: number; selected: number }>();
    const byRoleMap = new Map<string, { role: string; applications: number; selected: number; pkgs: number[] }>();
    const selectedPackages: number[] = [];

    for (const a of apps) {
      const colEntry = byCollegeMap.get(a.college_name) || {
        college: a.college_name,
        applications: 0,
        shortlisted: 0,
        selected: 0,
      };
      colEntry.applications++;
      if (a.status === "Shortlisted" || a.status === "Interview Scheduled") colEntry.shortlisted++;
      if (a.status === "Hired") colEntry.selected++;
      byCollegeMap.set(a.college_name, colEntry);

      const code = a.department_code || "Other";
      const deptEntry = byDeptMap.get(code) || {
        code,
        department: deptLabelMap[code] || code,
        applications: 0,
        selected: 0,
      };
      deptEntry.applications++;
      if (a.status === "Hired") deptEntry.selected++;
      byDeptMap.set(code, deptEntry);

      const parsedPkg = parseLpa(a.offer_package || a.package_ctc);
      const pkgVal = parsedPkg !== null ? parsedPkg : Number(a.package_numeric_lpa) > 0 ? Number(a.package_numeric_lpa) : null;
      const roleEntry = byRoleMap.get(a.role_applied) || {
        role: a.role_applied,
        applications: 0,
        selected: 0,
        pkgs: [] as number[],
      };
      roleEntry.applications++;
      if (a.status === "Hired") roleEntry.selected++;
      if (pkgVal !== null) roleEntry.pkgs.push(pkgVal);
      byRoleMap.set(a.role_applied, roleEntry);

      if (a.status === "Hired" && pkgVal !== null) {
        selectedPackages.push(pkgVal);
      }
    }

    const collegeWise = Array.from(byCollegeMap.values()).map((c) => ({
      ...c,
      placementRate: c.applications > 0 ? Number(((c.selected / c.applications) * 100).toFixed(1)) : 0,
    }));

    const departmentWise = Array.from(byDeptMap.values()).map((d) => ({
      ...d,
      placementRate: d.applications > 0 ? Number(((d.selected / d.applications) * 100).toFixed(1)) : 0,
    }));

    const roleWise = Array.from(byRoleMap.values()).map((r) => {
      const avg = r.pkgs.length > 0 ? r.pkgs.reduce((acc, v) => acc + v, 0) / r.pkgs.length : null;
      return {
        role: r.role,
        applications: r.applications,
        selected: r.selected,
        avgPackage: avg !== null ? `₹${avg.toFixed(1)} LPA` : "–",
      };
    });

    const highestPkg = selectedPackages.length > 0 ? `₹${Math.max(...selectedPackages).toFixed(1)} LPA` : "–";
    const lowestPkg = selectedPackages.length > 0 ? `₹${Math.min(...selectedPackages).toFixed(1)} LPA` : "–";
    const avgPkg =
      selectedPackages.length > 0
        ? `₹${(selectedPackages.reduce((acc, v) => acc + v, 0) / selectedPackages.length).toFixed(1)} LPA`
        : "–";

    const packageBuckets = [
      { label: "₹3–5 LPA", count: selectedPackages.filter((v) => v >= 3 && v < 5).length },
      { label: "₹5–8 LPA", count: selectedPackages.filter((v) => v >= 5 && v < 8).length },
      { label: "₹8–12 LPA", count: selectedPackages.filter((v) => v >= 8 && v < 12).length },
      { label: "₹12+ LPA", count: selectedPackages.filter((v) => v >= 12).length },
    ];

    const monthLabels = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthIndexMap: Record<string, number> = { Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
    const applicationTrend = monthLabels.map((label) => ({
      label,
      value: apps.filter((a) => {
        if (!a.applied_on) return false;
        const m = new Date(a.applied_on).getMonth();
        return m === monthIndexMap[label];
      }).length,
    }));

    return res.json({
      filterOptions,
      kpis: {
        totalApplications: apps.length,
        shortlisted: apps.filter((a) => a.status === "Shortlisted").length,
        interviews: Math.max(filteredInts.length, apps.filter((a) => a.status === "Interview Scheduled").length),
        hired: apps.filter((a) => a.status === "Hired").length,
        rejected: apps.filter((a) => a.status === "Rejected").length,
        avgPackage: avgPkg,
      },
      collegeWise,
      departmentWise,
      roleWise,
      packageAnalysis: {
        highest: highestPkg,
        average: avgPkg,
        lowest: lowestPkg,
      },
      packageBuckets,
      applicationTrend,
    });
  } catch (err) {
    console.error("Company reports error:", err);
    return res.status(500).json({ error: "Failed to load company reports" });
  }
});

// PUT /api/company/settings
router.put("/settings", async (req: AuthedRequest, res: Response) => {
  try {
    const { notificationSettings, meetingSettings, interviewSettings } = req.body;
    const upd = await pool.query(
      `UPDATE companies SET
        notification_settings = COALESCE($2::jsonb, notification_settings),
        meeting_settings = COALESCE($3::jsonb, meeting_settings),
        interview_settings = COALESCE($4::jsonb, interview_settings)
       WHERE id = $1 RETURNING notification_settings, meeting_settings, interview_settings`,
      [
        req.user!.companyId,
        notificationSettings ? JSON.stringify(notificationSettings) : null,
        meetingSettings ? JSON.stringify(meetingSettings) : null,
        interviewSettings ? JSON.stringify(interviewSettings) : null,
      ]
    );
    return res.json(upd.rows[0]);
  } catch (err) {
    console.error("Company settings error:", err);
    return res.status(500).json({ error: "Failed to save company settings" });
  }
});

// ==================================================================
// MULTI-ROUND INTERVIEW PIPELINE ROUTES (Interview Management)
// ==================================================================

async function ensureDefaultRoundsForDrive(driveId: number, companyId: number, selectionRounds?: string[]) {
  const existing = await pool.query(
    `SELECT * FROM interview_rounds WHERE drive_id = $1 ORDER BY round_order ASC, id ASC`,
    [driveId]
  );
  if (existing.rows.length > 0) return existing.rows;

  const baseNames =
    Array.isArray(selectionRounds) && selectionRounds.length > 0
      ? selectionRounds.map((s) => String(s || "").trim()).filter(Boolean)
      : ["Aptitude Test", "Personal Interview", "HR / Leadership Interview", "Final Selection"];

  const defaults = baseNames.map((name, idx) => ({
    title: name,
    round_order: idx + 1,
    status: idx === 0 ? "In Progress" : idx === baseNames.length - 1 ? "Pending" : "Upcoming",
  }));

  for (const r of defaults) {
    await pool.query(
      `INSERT INTO interview_rounds (drive_id, company_id, round_order, title, status, mode)
       VALUES ($1, $2, $3, $4, $5, 'Online')`,
      [driveId, companyId, r.round_order, r.title, r.status]
    );
  }

  const inserted = await pool.query(
    `SELECT * FROM interview_rounds WHERE drive_id = $1 ORDER BY round_order ASC, id ASC`,
    [driveId]
  );
  return inserted.rows;
}

// GET /api/company/interview-pipeline
router.get("/interview-pipeline", async (req: AuthedRequest, res: Response) => {
  try {
    await Promise.all([ensureInterviewPipelineSchema(), ensureTalentDecisionSchema()]);
    const companyId = req.user!.companyId!;
    const requestedDriveId = req.query.driveId ? Number(req.query.driveId) : null;
    const ensureStudentId = req.query.studentId ? Number(req.query.studentId) : null;

    const compRes = await pool.query(`SELECT * FROM companies WHERE id = $1`, [companyId]);
    const company = compRes.rows[0] || null;
    const compName = company?.company_name || "Company";

    // Auto-create drives from real placement_requests if none exist yet
    let drivesRes = await pool.query(
      `SELECT * FROM interview_drives WHERE company_id = $1 ORDER BY id ASC`,
      [companyId]
    );

    if (drivesRes.rows.length === 0) {
      const prRes = await pool.query(
        `SELECT * FROM placement_requests
         WHERE company_id = $1
         ORDER BY CASE WHEN status = 'Accepted' THEN 0 ELSE 1 END, id ASC`,
        [companyId]
      );

      if (prRes.rows.length > 0) {
        const seenRoles = new Set<string>();
        for (const pr of prRes.rows) {
          const roleKey = String(pr.job_title || "Campus Interview Drive").trim().toLowerCase();
          if (seenRoles.has(roleKey)) continue;
          seenRoles.add(roleKey);
          const batchLabel =
            Array.isArray(pr.passing_years) && pr.passing_years.length > 0
              ? `${pr.passing_years[0]} Batch`
              : "2026 Batch";
          const ins = await pool.query(
            `INSERT INTO interview_drives (
               company_id, placement_request_id, title, role_title, batch_year,
               description, location, package_ctc
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
            [
              companyId,
              pr.id,
              compName,
              pr.job_title || "Campus Interview Drive",
              batchLabel,
              pr.job_description || "",
              pr.hiring_mode || "On-Campus & Online",
              pr.package_ctc || "",
            ]
          );
          const roundsArr = Array.isArray(pr.selection_rounds) ? pr.selection_rounds : [];
          await ensureDefaultRoundsForDrive(ins.rows[0].id, companyId, roundsArr);
        }
      } else {
        const ins = await pool.query(
          `INSERT INTO interview_drives (company_id, title, role_title, batch_year)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [companyId, compName, "Campus Interview Drive", "2026 Batch"]
        );
        await ensureDefaultRoundsForDrive(ins.rows[0].id, companyId);
      }

      drivesRes = await pool.query(
        `SELECT * FROM interview_drives WHERE company_id = $1 ORDER BY id ASC`,
        [companyId]
      );
    }

    const drives = drivesRes.rows;
    const activeDrive =
      (requestedDriveId ? drives.find((d) => d.id === requestedDriveId) : null) || drives[0];

    const rounds = await ensureDefaultRoundsForDrive(activeDrive.id, companyId);

    // Sync candidates shortlisted from Talent Pool into matching rounds of the primary drive
    const shRes = await pool.query(
      `SELECT sh.*
       FROM shortlists sh
       JOIN students s ON s.id = sh.student_id
       WHERE sh.company_id = $1 AND s.college_id IS NOT NULL
         AND sh.status IN ('Shortlisted', 'Interview', 'Selected', 'Rejected')`,
      [companyId]
    );

    const inDriveRes = await pool.query(
      `SELECT DISTINCT student_id FROM interview_round_candidates WHERE drive_id = $1`,
      [activeDrive.id]
    );
    const alreadyInDrive = new Set<number>(inDriveRes.rows.map((r) => Number(r.student_id)));

    const roundLookup = [...rounds];
    for (const sh of shRes.rows) {
      const sid = Number(sh.student_id);
      if (alreadyInDrive.has(sid)) continue;

      let targetRound = roundLookup[0];
      if (sh.next_round_name) {
        const match = roundLookup.find(
          (r) => String(r.title || "").trim().toLowerCase() === String(sh.next_round_name).trim().toLowerCase()
        );
        if (match) {
          targetRound = match;
        } else {
          // Insert custom round scheduled in Talent Pool so candidate lands in exact round
          const nextOrd = roundLookup.reduce((m, r) => Math.max(m, Number(r.round_order || 0)), 0) + 1;
          const insR = await pool.query(
            `INSERT INTO interview_rounds (
               drive_id, company_id, round_order, title, status, mode,
               scheduled_date, scheduled_time, duration, venue_location, notes
             ) VALUES ($1,$2,$3,$4,'In Progress',$5,$6,$7,$8,$9,$10) RETURNING *`,
            [
              activeDrive.id,
              companyId,
              nextOrd,
              sh.next_round_name,
              sh.round_mode === "Offline" ? "Offline" : "Online",
              sh.scheduled_date || null,
              sh.scheduled_time || null,
              sh.duration || "60 Minutes",
              sh.venue_location || null,
              sh.instructions || "",
            ]
          );
          targetRound = insR.rows[0];
          roundLookup.push(targetRound);
        }
      }

      const mappedStatus =
        sh.status === "Selected"
          ? "Selected"
          : sh.status === "Rejected"
          ? "Rejected"
          : "In Review";

      await pool.query(
        `INSERT INTO interview_round_candidates (round_id, drive_id, company_id, student_id, status)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (round_id, student_id) DO NOTHING`,
        [targetRound.id, activeDrive.id, companyId, sid, mappedStatus]
      );
      alreadyInDrive.add(sid);
    }

    // If user navigated from Talent Pool for a specific studentId, ensure that student is in Round 1
    let focusedRoundId: number | null = null;
    if (ensureStudentId && Number.isFinite(ensureStudentId)) {
      const stuCheck = await pool.query(
        `SELECT id FROM students WHERE id = $1 AND college_id IS NOT NULL`,
        [ensureStudentId]
      );
      if (stuCheck.rows.length > 0) {
        if (!alreadyInDrive.has(ensureStudentId) && roundLookup[0]) {
          await pool.query(
            `INSERT INTO interview_round_candidates (round_id, drive_id, company_id, student_id, status)
             VALUES ($1,$2,$3,$4,'In Review')
             ON CONFLICT (round_id, student_id) DO NOTHING`,
            [roundLookup[0].id, activeDrive.id, companyId, ensureStudentId]
          );
          focusedRoundId = roundLookup[0].id;
        } else {
          const curR = await pool.query(
            `SELECT rc.round_id
             FROM interview_round_candidates rc
             JOIN interview_rounds ir ON ir.id = rc.round_id
             WHERE rc.drive_id = $1 AND rc.student_id = $2
             ORDER BY ir.round_order DESC, rc.id DESC LIMIT 1`,
            [activeDrive.id, ensureStudentId]
          );
          focusedRoundId = curR.rows[0]?.round_id ?? roundLookup[0]?.id ?? null;
        }
      }
    }

    const finalRoundsRes = await pool.query(
      `SELECT ir.*, m.room_code AS meeting_room_code
       FROM interview_rounds ir
       LEFT JOIN meetings m ON m.id = ir.meeting_id
       WHERE ir.drive_id = $1
       ORDER BY ir.round_order ASC, ir.id ASC`,
      [activeDrive.id]
    );

    const candRes = await pool.query(
      `SELECT rc.id AS entry_id, rc.round_id, rc.drive_id, rc.marks, rc.status AS round_status,
              rc.remarks, rc.is_draft, rc.updated_at AS entry_updated_at,
              s.*, col.college_name,
              sh.status AS shortlist_status, sh.next_round_name
       FROM interview_round_candidates rc
       JOIN students s ON s.id = rc.student_id
       JOIN colleges col ON col.id = s.college_id
       LEFT JOIN shortlists sh ON sh.company_id = $1 AND sh.student_id = s.id
       WHERE rc.drive_id = $2
       ORDER BY rc.id ASC`,
      [companyId, activeDrive.id]
    );

    const poolRes = await pool.query(
      `SELECT s.id, s.full_name, s.enrollment_no, s.department_code, s.cgpa,
              s.college_id, col.college_name
       FROM students s
       JOIN colleges col ON col.id = s.college_id
       WHERE s.college_id IS NOT NULL
       ORDER BY s.cgpa DESC, s.full_name ASC`
    );

    const acceptedCollegesRes = await pool.query(
      `SELECT DISTINCT col.id, col.college_name
       FROM placement_requests pr
       JOIN colleges col ON col.id = pr.college_id
       WHERE pr.company_id = $1 AND pr.status = 'Accepted'`,
      [companyId]
    );

    return res.json({
      company,
      drives,
      activeDrive,
      rounds: finalRoundsRes.rows,
      entries: candRes.rows,
      poolCandidates: poolRes.rows,
      collegesCount: acceptedCollegesRes.rows.length || new Set(candRes.rows.map((r) => r.college_id)).size,
      focusedRoundId,
      focusedStudentId: ensureStudentId,
    });
  } catch (err) {
    console.error("Load interview pipeline error:", err);
    return res.status(500).json({ error: "Failed to load interview pipeline" });
  }
});

// POST /api/company/interview-pipeline/drives
router.post("/interview-pipeline/drives", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const { title, roleTitle, batchYear, description, location, packageCtc } = req.body;
    if (!roleTitle) {
      return res.status(400).json({ error: "Role / Job title is required" });
    }
    const compRes = await pool.query(`SELECT company_name FROM companies WHERE id = $1`, [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";
    const ins = await pool.query(
      `INSERT INTO interview_drives (company_id, title, role_title, batch_year, description, location, package_ctc)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        companyId,
        String(title || compName).trim(),
        String(roleTitle).trim(),
        String(batchYear || "2026 Batch").trim(),
        description || "",
        location || "",
        packageCtc || "",
      ]
    );
    await ensureDefaultRoundsForDrive(ins.rows[0].id, companyId);
    return res.status(201).json({ drive: ins.rows[0] });
  } catch (err) {
    console.error("Create drive error:", err);
    return res.status(500).json({ error: "Failed to create interview drive" });
  }
});

// PATCH /api/company/interview-pipeline/drives/:driveId
router.patch("/interview-pipeline/drives/:driveId", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const driveId = Number(req.params.driveId);
    const { title, roleTitle, batchYear, description, location, packageCtc } = req.body;
    const upd = await pool.query(
      `UPDATE interview_drives
       SET title = COALESCE($3, title),
           role_title = COALESCE($4, role_title),
           batch_year = COALESCE($5, batch_year),
           description = COALESCE($6, description),
           location = COALESCE($7, location),
           package_ctc = COALESCE($8, package_ctc),
           updated_at = NOW()
       WHERE id = $1 AND company_id = $2 RETURNING *`,
      [driveId, companyId, title || null, roleTitle || null, batchYear || null, description ?? null, location ?? null, packageCtc ?? null]
    );
    if (upd.rows.length === 0) return res.status(404).json({ error: "Interview drive not found" });
    return res.json({ drive: upd.rows[0] });
  } catch (err) {
    console.error("Update drive error:", err);
    return res.status(500).json({ error: "Failed to update interview drive" });
  }
});

// POST /api/company/interview-pipeline/rounds
router.post("/interview-pipeline/rounds", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const {
      driveId,
      title,
      status,
      mode,
      scheduledDate,
      scheduledTime,
      duration,
      venueLocation,
      notes,
    } = req.body;

    if (!driveId || !String(title || "").trim()) {
      return res.status(400).json({ error: "Drive ID and round name are required" });
    }

    await client.query("BEGIN");
    const ordRes = await client.query(
      `SELECT COALESCE(MAX(round_order), 0)::int AS max_ord FROM interview_rounds WHERE drive_id = $1 AND company_id = $2`,
      [Number(driveId), companyId]
    );
    const nextOrder = Number(ordRes.rows[0]?.max_ord || 0) + 1;

    let meetingId: number | null = null;
    if ((mode || "Online") === "Online" && scheduledDate && scheduledTime) {
      const compRes = await client.query(`SELECT company_name FROM companies WHERE id = $1`, [companyId]);
      const colRes = await client.query(
        `SELECT DISTINCT col.id AS "collegeId", col.college_name AS "collegeName"
         FROM placement_requests pr
         JOIN colleges col ON col.id = pr.college_id
         WHERE pr.company_id = $1 AND pr.status = 'Accepted'`,
        [companyId]
      );
      const mRes = await client.query(
        `INSERT INTO meetings (
           title, description, organizer_role, organizer_company_id, organizer_name,
           meeting_type, meeting_date, start_time, end_time, target_colleges,
           target_departments, participant_count, audience_label, college_status, company_status,
           published_to_students, room_code
         ) VALUES ($1,$2,'company',$3,$4,'Interview',$5,$6,$7,$8::jsonb,'{"All Departments"}',25,'Interview Round Candidates','Scheduled','Upcoming',true,$9)
         RETURNING id`,
        [
          `${String(title).trim()} – ${compRes.rows[0]?.company_name || "Interview"}`,
          notes || `Interview round (${String(title).trim()}) conducted online via Placement Hub.`,
          companyId,
          compRes.rows[0]?.company_name || "Company",
          scheduledDate,
          scheduledTime,
          duration || "60 Minutes",
          JSON.stringify(colRes.rows),
          `rnd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ]
      );
      meetingId = mRes.rows[0].id;
    }

    const ins = await client.query(
      `INSERT INTO interview_rounds (
         drive_id, company_id, round_order, title, status, mode,
         scheduled_date, scheduled_time, duration, venue_location, meeting_id, notes
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        Number(driveId),
        companyId,
        nextOrder,
        String(title).trim(),
        status || "Upcoming",
        mode || "Online",
        scheduledDate || null,
        scheduledTime || null,
        duration || "60 Minutes",
        venueLocation || null,
        meetingId,
        notes || "",
      ]
    );
    await client.query("COMMIT");
    return res.status(201).json({ round: ins.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Add round error:", err);
    return res.status(500).json({ error: "Failed to create round" });
  } finally {
    client.release();
  }
});

// PATCH /api/company/interview-pipeline/rounds/:roundId
router.patch("/interview-pipeline/rounds/:roundId", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    const {
      title,
      status,
      mode,
      scheduledDate,
      scheduledTime,
      duration,
      venueLocation,
      notes,
    } = req.body;

    const existing = await client.query(
      `SELECT * FROM interview_rounds WHERE id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    if (existing.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    const prev = existing.rows[0];

    await client.query("BEGIN");
    let meetingId: number | null = prev.meeting_id || null;
    const effMode = mode || prev.mode || "Online";
    const effDate = scheduledDate !== undefined ? scheduledDate : prev.scheduled_date;
    const effTime = scheduledTime !== undefined ? scheduledTime : prev.scheduled_time;
    const effTitle = title || prev.title;

    if (effMode === "Online" && effDate && effTime && !meetingId) {
      const compRes = await client.query(`SELECT company_name FROM companies WHERE id = $1`, [companyId]);
      const colRes = await client.query(
        `SELECT DISTINCT col.id AS "collegeId", col.college_name AS "collegeName"
         FROM placement_requests pr
         JOIN colleges col ON col.id = pr.college_id
         WHERE pr.company_id = $1 AND pr.status = 'Accepted'`,
        [companyId]
      );
      const mRes = await client.query(
        `INSERT INTO meetings (
           title, description, organizer_role, organizer_company_id, organizer_name,
           meeting_type, meeting_date, start_time, end_time, target_colleges,
           target_departments, participant_count, audience_label, college_status, company_status,
           published_to_students, room_code
         ) VALUES ($1,$2,'company',$3,$4,'Interview',$5,$6,$7,$8::jsonb,'{"All Departments"}',25,'Interview Round Candidates','Scheduled','Upcoming',true,$9)
         RETURNING id`,
        [
          `${effTitle} – ${compRes.rows[0]?.company_name || "Interview"}`,
          notes || prev.notes || `Interview round (${effTitle}) conducted online via Placement Hub.`,
          companyId,
          compRes.rows[0]?.company_name || "Company",
          effDate,
          effTime,
          duration || prev.duration || "60 Minutes",
          JSON.stringify(colRes.rows),
          `rnd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ]
      );
      meetingId = mRes.rows[0].id;
    }

    const upd = await client.query(
      `UPDATE interview_rounds
       SET title = COALESCE($3, title),
           status = COALESCE($4, status),
           mode = COALESCE($5, mode),
           scheduled_date = COALESCE($6, scheduled_date),
           scheduled_time = COALESCE($7, scheduled_time),
           duration = COALESCE($8, duration),
           venue_location = COALESCE($9, venue_location),
           notes = COALESCE($10, notes),
           meeting_id = $11
       WHERE id = $1 AND company_id = $2 RETURNING *`,
      [
        roundId,
        companyId,
        title || null,
        status || null,
        mode || null,
        scheduledDate !== undefined ? scheduledDate : null,
        scheduledTime !== undefined ? scheduledTime : null,
        duration || null,
        venueLocation !== undefined ? venueLocation : null,
        notes !== undefined ? notes : null,
        meetingId,
      ]
    );

    await client.query("COMMIT");
    return res.json({ round: upd.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Update round error:", err);
    return res.status(500).json({ error: "Failed to update round" });
  } finally {
    client.release();
  }
});

// DELETE /api/company/interview-pipeline/rounds/:roundId
router.delete("/interview-pipeline/rounds/:roundId", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    const del = await pool.query(
      `DELETE FROM interview_rounds WHERE id = $1 AND company_id = $2 RETURNING drive_id`,
      [roundId, companyId]
    );
    if (del.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    // Re-number remaining rounds cleanly
    const rem = await pool.query(
      `SELECT id FROM interview_rounds WHERE drive_id = $1 ORDER BY round_order ASC, id ASC`,
      [del.rows[0].drive_id]
    );
    for (let i = 0; i < rem.rows.length; i++) {
      await pool.query(`UPDATE interview_rounds SET round_order = $1 WHERE id = $2`, [i + 1, rem.rows[i].id]);
    }
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete round error:", err);
    return res.status(500).json({ error: "Failed to delete round" });
  }
});

// POST /api/company/interview-pipeline/rounds/:roundId/candidates (Add / Remove candidates)
router.post("/interview-pipeline/rounds/:roundId/candidates", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    const { addStudentIds = [], removeStudentIds = [] } = req.body as {
      addStudentIds?: number[];
      removeStudentIds?: number[];
    };

    const rndRes = await client.query(
      `SELECT * FROM interview_rounds WHERE id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    if (rndRes.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    const round = rndRes.rows[0];

    await client.query("BEGIN");
    if (Array.isArray(removeStudentIds) && removeStudentIds.length > 0) {
      await client.query(
        `DELETE FROM interview_round_candidates WHERE round_id = $1 AND company_id = $2 AND student_id = ANY($3::int[])`,
        [roundId, companyId, removeStudentIds.map(Number)]
      );
    }

    for (const sidRaw of addStudentIds) {
      const sid = Number(sidRaw);
      if (!Number.isFinite(sid)) continue;
      await client.query(
        `INSERT INTO interview_round_candidates (round_id, drive_id, company_id, student_id, status)
         VALUES ($1,$2,$3,$4,'In Review')
         ON CONFLICT (round_id, student_id) DO NOTHING`,
        [roundId, round.drive_id, companyId, sid]
      );
    }
    await client.query("COMMIT");
    return res.json({ updated: true, added: addStudentIds.length, removed: removeStudentIds.length });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Update round candidates error:", err);
    return res.status(500).json({ error: "Failed to update round candidates" });
  } finally {
    client.release();
  }
});

// POST /api/company/interview-pipeline/rounds/:roundId/decision
router.post("/interview-pipeline/rounds/:roundId/decision", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await Promise.all([ensureInterviewPipelineSchema(), ensureTalentDecisionSchema()]);
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    const { studentIds, action, targetRoundId, marks, remarks } = req.body as {
      studentIds: number[];
      action: "Select" | "Next Round" | "Reject" | "Hold" | "In Review" | "Update";
      targetRoundId?: number;
      marks?: string;
      remarks?: string;
    };

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ error: "Select at least one candidate first" });
    }

    const rndRes = await client.query(
      `SELECT * FROM interview_rounds WHERE id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    if (rndRes.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    const round = rndRes.rows[0];

    let destRound: any = null;
    if (action === "Next Round") {
      if (targetRoundId) {
        const tRes = await client.query(
          `SELECT * FROM interview_rounds WHERE id = $1 AND drive_id = $2 AND company_id = $3`,
          [Number(targetRoundId), round.drive_id, companyId]
        );
        destRound = tRes.rows[0] || null;
      } else {
        const tRes = await client.query(
          `SELECT * FROM interview_rounds
           WHERE drive_id = $1 AND company_id = $2 AND round_order > $3
           ORDER BY round_order ASC, id ASC LIMIT 1`,
          [round.drive_id, companyId, round.round_order]
        );
        destRound = tRes.rows[0] || null;
      }
      if (!destRound) {
        return res.status(400).json({ error: "No subsequent round available. Click '+ Add Next Round' first." });
      }
    }

    await client.query("BEGIN");
    const statusMap: Record<string, string> = {
      Select: "Selected",
      "Next Round": "Shortlisted",
      Reject: "Rejected",
      Hold: "On Hold",
      "In Review": "In Review",
    };

    for (const rawSid of studentIds) {
      const sid = Number(rawSid);
      const nextStatus = statusMap[action];
      await client.query(
        `UPDATE interview_round_candidates
         SET status = COALESCE($3, status),
             marks = CASE WHEN $4::varchar IS NOT NULL THEN $4 ELSE marks END,
             remarks = CASE WHEN $5::text IS NOT NULL THEN $5 ELSE remarks END,
             is_draft = true,
             updated_at = NOW()
         WHERE round_id = $1 AND student_id = $2`,
        [roundId, sid, nextStatus || null, marks !== undefined ? marks : null, remarks !== undefined ? remarks : null]
      );

      if (action === "Next Round" && destRound) {
        await client.query(
          `INSERT INTO interview_round_candidates (round_id, drive_id, company_id, student_id, status, is_draft)
           VALUES ($1,$2,$3,$4,'In Review',true)
           ON CONFLICT (round_id, student_id)
           DO UPDATE SET status = CASE WHEN interview_round_candidates.status = 'Rejected' THEN 'In Review' ELSE interview_round_candidates.status END,
                         updated_at = NOW()`,
          [destRound.id, round.drive_id, companyId, sid]
        );
        if (destRound.status === "Upcoming" || destRound.status === "Pending") {
          await client.query(
            `UPDATE interview_rounds SET status = 'In Progress' WHERE id = $1`,
            [destRound.id]
          );
        }
        await client.query(
          `INSERT INTO shortlists (company_id, student_id, status, next_round_name, is_published, updated_at)
           VALUES ($1,$2,'Shortlisted',$3,false,NOW())
           ON CONFLICT (company_id, student_id)
           DO UPDATE SET status = 'Shortlisted', next_round_name = EXCLUDED.next_round_name, is_published = false, updated_at = NOW()`,
          [companyId, sid, destRound.title]
        );
      } else if (action === "Select" || action === "Reject") {
        const shStatus = action === "Select" ? "Selected" : "Rejected";
        await client.query(
          `INSERT INTO shortlists (company_id, student_id, status, next_round_name, is_published, updated_at)
           VALUES ($1,$2,$3,$4,false,NOW())
           ON CONFLICT (company_id, student_id)
           DO UPDATE SET status = EXCLUDED.status, next_round_name = EXCLUDED.next_round_name, is_published = false, updated_at = NOW()`,
          [companyId, sid, shStatus, round.title]
        );
      }
    }

    await client.query("COMMIT");
    metric("interview_pipeline.decision", studentIds.length, { action: action.toLowerCase().replace(/\s+/g, "_") });
    return res.json({
      updated: true,
      count: studentIds.length,
      movedToRound: destRound ? destRound.title : null,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Round decision error:", err);
    return res.status(500).json({ error: "Failed to save candidate decision" });
  } finally {
    client.release();
  }
});

// POST /api/company/interview-pipeline/rounds/:roundId/bulk-upload
router.post("/interview-pipeline/rounds/:roundId/bulk-upload", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    const { rows = [] } = req.body as {
      rows: Array<{ identifier: string; marks?: string; status?: string }>;
    };

    const rndRes = await client.query(
      `SELECT * FROM interview_rounds WHERE id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    if (rndRes.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    const round = rndRes.rows[0];

    const stuRes = await client.query(
      `SELECT id, LOWER(COALESCE(enrollment_no, '')) AS roll, LOWER(COALESCE(full_name, '')) AS name
       FROM students WHERE college_id IS NOT NULL`
    );

    const allowedStatuses = new Set(["In Review", "Shortlisted", "Selected", "Rejected", "On Hold"]);
    let updatedCount = 0;
    const unmatched: string[] = [];

    await client.query("BEGIN");
    for (const item of rows) {
      const idLower = String(item.identifier || "").trim().toLowerCase();
      if (!idLower) continue;
      const stu = stuRes.rows.find((s) => s.roll === idLower || s.name === idLower);
      if (!stu) {
        unmatched.push(item.identifier);
        continue;
      }
      const normalizedStatus = allowedStatuses.has(String(item.status || "").trim())
        ? String(item.status).trim()
        : null;
      await client.query(
        `INSERT INTO interview_round_candidates (round_id, drive_id, company_id, student_id, marks, status)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (round_id, student_id)
         DO UPDATE SET
           marks = COALESCE($5, interview_round_candidates.marks),
           status = COALESCE($6, interview_round_candidates.status),
           updated_at = NOW()`,
        [
          roundId,
          round.drive_id,
          companyId,
          stu.id,
          item.marks ? String(item.marks).trim() : null,
          normalizedStatus || "In Review",
        ]
      );
      updatedCount++;
    }
    await client.query("COMMIT");
    return res.json({ updatedCount, unmatched });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Bulk upload results error:", err);
    return res.status(500).json({ error: "Failed to upload results" });
  } finally {
    client.release();
  }
});

// POST /api/company/interview-pipeline/rounds/:roundId/draft
router.post("/interview-pipeline/rounds/:roundId/draft", async (req: AuthedRequest, res: Response) => {
  try {
    await ensureInterviewPipelineSchema();
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);
    await pool.query(
      `UPDATE interview_round_candidates SET is_draft = true, updated_at = NOW() WHERE round_id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    return res.json({ savedDraft: true });
  } catch (err) {
    console.error("Save round draft error:", err);
    return res.status(500).json({ error: "Failed to save draft" });
  }
});

// POST /api/company/interview-pipeline/rounds/:roundId/publish
router.post("/interview-pipeline/rounds/:roundId/publish", async (req: AuthedRequest, res: Response) => {
  const client = await pool.connect();
  try {
    await Promise.all([ensureInterviewPipelineSchema(), ensureTalentDecisionSchema()]);
    const companyId = req.user!.companyId!;
    const roundId = Number(req.params.roundId);

    const rndRes = await client.query(
      `SELECT * FROM interview_rounds WHERE id = $1 AND company_id = $2`,
      [roundId, companyId]
    );
    if (rndRes.rows.length === 0) return res.status(404).json({ error: "Round not found" });
    const round = rndRes.rows[0];

    await client.query("BEGIN");
    const compRes = await client.query(`SELECT company_name FROM companies WHERE id = $1`, [companyId]);
    const compName = compRes.rows[0]?.company_name || "Company";

    await client.query(
      `UPDATE interview_rounds SET is_published = true, published_at = NOW() WHERE id = $1`,
      [roundId]
    );
    await client.query(
      `UPDATE interview_round_candidates SET is_draft = false, updated_at = NOW() WHERE round_id = $1`,
      [roundId]
    );

    const rowsRes = await client.query(
      `SELECT rc.*, s.user_id AS student_user_id, s.college_id, col.user_id AS college_user_id
       FROM interview_round_candidates rc
       JOIN students s ON s.id = rc.student_id
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE rc.round_id = $1`,
      [roundId]
    );

    const notifiedColleges = new Set<number>();
    let publishedCount = 0;

    for (const row of rowsRes.rows) {
      if (!["Shortlisted", "Selected", "Rejected", "On Hold"].includes(row.status)) continue;
      publishedCount++;

      const shortlistStatus =
        row.status === "Selected"
          ? "Selected"
          : row.status === "Rejected"
          ? "Rejected"
          : "Shortlisted";
      await client.query(
        `INSERT INTO shortlists (company_id, student_id, status, next_round_name, is_published, published_at, updated_at)
         VALUES ($1,$2,$3,$4,true,NOW(),NOW())
         ON CONFLICT (company_id, student_id)
         DO UPDATE SET status = EXCLUDED.status, next_round_name = EXCLUDED.next_round_name, is_published = true, published_at = NOW(), updated_at = NOW()`,
        [companyId, row.student_id, shortlistStatus, round.title]
      );

      const appStatus =
        row.status === "Selected"
          ? "Hired"
          : row.status === "Rejected"
          ? "Rejected"
          : "Shortlisted";
      await client.query(
        `UPDATE applications SET status = $3, updated_at = NOW() WHERE company_id = $1 AND student_id = $2`,
        [companyId, row.student_id, appStatus]
      );

      if (row.student_user_id) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, $2, $3, 'interview', '/student/applications')`,
          [
            row.student_user_id,
            `${compName} – ${round.title} Result Published`,
            `Your status for ${round.title} is: ${row.status}${row.marks ? ` (Score: ${row.marks})` : ""}.`,
          ]
        );
      }
      if (row.college_user_id && !notifiedColleges.has(row.college_user_id)) {
        notifiedColleges.add(row.college_user_id);
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, $2, $3, 'interview', '/college/companies')`,
          [
            row.college_user_id,
            `${compName} Published ${round.title} Results`,
            `${compName} published round results for ${round.title}.`,
          ]
        );
      }
    }

    await client.query("COMMIT");
    metric("interview_pipeline.published", 1, { outcome: "success" });
    return res.json({ published: true, publishedCount });
  } catch (err) {
    await client.query("ROLLBACK");
    metric("interview_pipeline.published", 1, { outcome: "error" });
    console.error("Publish round results error:", err);
    return res.status(500).json({ error: "Failed to publish round results" });
  } finally {
    client.release();
  }
});

export default router;
