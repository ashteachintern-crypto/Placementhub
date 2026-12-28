import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../db/pool";
import { AuthedRequest, requireAuth, signAuthToken, UserRole } from "../middleware/auth";

const router = Router();

async function buildUserSession(userRow: any) {
  let entity: any = null;
  let collegeId: number | null = null;
  let companyId: number | null = null;
  let studentId: number | null = null;

  if (userRow.role === "college") {
    const cRes = await pool.query("SELECT * FROM colleges WHERE user_id = $1 LIMIT 1", [userRow.id]);
    entity = cRes.rows[0] || null;
    collegeId = entity?.id ?? null;
  } else if (userRow.role === "company") {
    const cRes = await pool.query("SELECT * FROM companies WHERE user_id = $1 LIMIT 1", [userRow.id]);
    entity = cRes.rows[0] || null;
    companyId = entity?.id ?? null;
  } else if (userRow.role === "student") {
    const sRes = await pool.query(
      `SELECT s.*, col.college_name, col.college_code
       FROM students s
       LEFT JOIN colleges col ON col.id = s.college_id
       WHERE s.user_id = $1 LIMIT 1`,
      [userRow.id]
    );
    entity = sRes.rows[0] || null;
    studentId = entity?.id ?? null;
    collegeId = entity?.college_id ?? null;
  }

  const token = signAuthToken({
    userId: userRow.id,
    role: userRow.role as UserRole,
    email: userRow.email,
    fullName: userRow.full_name,
    collegeId,
    companyId,
    studentId,
  });

  return {
    token,
    user: {
      id: userRow.id,
      role: userRow.role,
      email: userRow.email,
      mobile: userRow.mobile,
      fullName: userRow.full_name,
      collegeId,
      companyId,
      studentId,
      profile: entity,
    },
  };
}

// POST /api/auth/login
router.post("/login", async (req, res: Response) => {
  try {
    const { identifier, password, role } = req.body as {
      identifier?: string;
      password?: string;
      role?: UserRole;
    };
    if (!identifier || !password) {
      return res.status(400).json({ error: "Email/mobile and password are required" });
    }
    const cleanId = identifier.trim().toLowerCase();
    const q = await pool.query(
      `SELECT * FROM users
       WHERE (LOWER(email) = $1 OR REPLACE(COALESCE(mobile, ''), ' ', '') = REPLACE($2, ' ', ''))
       ${role ? "AND role = $3" : ""}
       LIMIT 1`,
      role ? [cleanId, identifier.trim(), role] : [cleanId, identifier.trim()]
    );
    if (q.rows.length === 0) {
      return res.status(401).json({ error: "No matching account found for this role" });
    }
    const userRow = q.rows[0];
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const session = await buildUserSession(userRow);
    return res.json(session);
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Login failed" });
  }
});

// POST /api/auth/demo-login
router.post("/demo-login", async (req, res: Response) => {
  try {
    const { preset } = req.body as {
      preset?: "college" | "company" | "student" | "student_unconnected";
    };
    const emailMap: Record<string, string> = {
      college: "tpo@abcit.ac.in",
      company: "official@abctechnologies.com",
      student: "demo.student@example.com",
      student_unconnected: "new.student@example.com",
    };
    const targetEmail = emailMap[preset || "college"];
    const q = await pool.query("SELECT * FROM users WHERE email = $1 LIMIT 1", [targetEmail]);
    if (q.rows.length === 0) {
      return res.status(404).json({ error: "Demo account not found" });
    }
    const session = await buildUserSession(q.rows[0]);
    return res.json(session);
  } catch (err) {
    console.error("Demo login error:", err);
    return res.status(500).json({ error: "Demo login failed" });
  }
});

// POST /api/auth/otp/send
router.post("/otp/send", async (req, res: Response) => {
  try {
    const { identifier, role } = req.body as { identifier?: string; role?: UserRole };
    if (!identifier) {
      return res.status(400).json({ error: "Email or mobile number is required" });
    }
    const cleanId = identifier.trim().toLowerCase();
    const q = await pool.query(
      `SELECT * FROM users
       WHERE (LOWER(email) = $1 OR REPLACE(COALESCE(mobile, ''), ' ', '') = REPLACE($2, ' ', ''))
       ${role ? "AND role = $3" : ""}
       LIMIT 1`,
      role ? [cleanId, identifier.trim(), role] : [cleanId, identifier.trim()]
    );
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    if (q.rows.length > 0) {
      await pool.query(
        `UPDATE users SET otp_code = $1, otp_expires_at = NOW() + INTERVAL '10 minutes' WHERE id = $2`,
        [otp, q.rows[0].id]
      );
    }
    return res.json({
      sent: true,
      message: "OTP sent to your registered contact.",
      demoOtp: otp,
    });
  } catch (err) {
    console.error("OTP send error:", err);
    return res.status(500).json({ error: "Failed to send OTP" });
  }
});

// POST /api/auth/otp/verify
router.post("/otp/verify", async (req, res: Response) => {
  try {
    const { identifier, otp, role } = req.body as {
      identifier?: string;
      otp?: string;
      role?: UserRole;
    };
    if (!identifier || !otp) {
      return res.status(400).json({ error: "Identifier and OTP are required" });
    }
    const cleanId = identifier.trim().toLowerCase();
    const q = await pool.query(
      `SELECT * FROM users
       WHERE (LOWER(email) = $1 OR REPLACE(COALESCE(mobile, ''), ' ', '') = REPLACE($2, ' ', ''))
       ${role ? "AND role = $3" : ""}
       LIMIT 1`,
      role ? [cleanId, identifier.trim(), role] : [cleanId, identifier.trim()]
    );
    if (q.rows.length === 0) {
      return res.status(404).json({ error: "Account not found" });
    }
    const userRow = q.rows[0];
    if (!userRow.otp_code || userRow.otp_code !== otp.trim()) {
      return res.status(401).json({ error: "Invalid OTP code" });
    }
    if (userRow.otp_expires_at && new Date(userRow.otp_expires_at) < new Date()) {
      return res.status(401).json({ error: "OTP has expired" });
    }
    await pool.query("UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = $1", [userRow.id]);
    const session = await buildUserSession(userRow);
    return res.json(session);
  } catch (err) {
    console.error("OTP verify error:", err);
    return res.status(500).json({ error: "OTP verification failed" });
  }
});

// POST /api/auth/register/company
router.post("/register/company", async (req, res: Response) => {
  const client = await pool.connect();
  try {
    const {
      companyName,
      businessType,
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
      password,
    } = req.body;

    if (!companyName || !officialEmail || !repName || !password) {
      return res.status(400).json({ error: "Required company and representative details are missing" });
    }
    const emailLower = (repEmail || officialEmail).trim().toLowerCase();
    const existing = await client.query("SELECT id FROM users WHERE LOWER(email) = $1", [emailLower]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 10);
    const uRes = await client.query(
      `INSERT INTO users (role, email, mobile, password_hash, full_name)
       VALUES ('company', $1, $2, $3, $4) RETURNING *`,
      [emailLower, repMobile || contactNumber || "", passwordHash, repName]
    );
    const userRow = uRes.rows[0];
    const shortCode = companyName.trim().slice(0, 1).toUpperCase();
    await client.query(
      `INSERT INTO companies (
        user_id, company_name, short_code, business_type, website, official_email,
        contact_number, office_address, city, state, pincode, rep_name,
        rep_designation, rep_mobile, rep_email
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        userRow.id,
        companyName,
        shortCode,
        businessType || "Private Limited",
        website || "",
        officialEmail.trim().toLowerCase(),
        contactNumber || "",
        officeAddress || "",
        city || "",
        state || "",
        pincode || "",
        repName,
        repDesignation || "HR Manager",
        repMobile || "",
        emailLower,
      ]
    );
    await client.query("COMMIT");
    const session = await buildUserSession(userRow);
    return res.status(201).json(session);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Company register error:", err);
    return res.status(500).json({ error: "Registration failed" });
  } finally {
    client.release();
  }
});

// POST /api/auth/register/college
router.post("/register/college", async (req, res: Response) => {
  const client = await pool.connect();
  try {
    const {
      collegeName,
      collegeType,
      affiliatedUniversity,
      officialEmail,
      contactNumber,
      city,
      state,
      pincode,
      fullAddress,
      officerName,
      officerDesignation,
      officerMobile,
      password,
    } = req.body;

    if (!collegeName || !officialEmail || !officerName || !password) {
      return res.status(400).json({ error: "Required college and officer details are missing" });
    }
    const emailLower = officialEmail.trim().toLowerCase();
    const existing = await client.query("SELECT id FROM users WHERE LOWER(email) = $1", [emailLower]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 10);
    const uRes = await client.query(
      `INSERT INTO users (role, email, mobile, password_hash, full_name)
       VALUES ('college', $1, $2, $3, $4) RETURNING *`,
      [emailLower, officerMobile || contactNumber || "", passwordHash, officerName]
    );
    const userRow = uRes.rows[0];
    const prefix = collegeName
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 5)
      .toUpperCase() || "CLG";
    const generatedCode = `${prefix}${Math.floor(100 + Math.random() * 900)}`;

    const cRes = await client.query(
      `INSERT INTO colleges (
        user_id, college_name, college_code, college_type, affiliated_university,
        official_email, contact_number, city, state, pincode, full_address,
        officer_name, officer_designation, officer_email, officer_mobile
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
      [
        userRow.id,
        collegeName,
        generatedCode,
        collegeType || "Private",
        affiliatedUniversity || "",
        emailLower,
        contactNumber || "",
        city || "",
        state || "",
        pincode || "",
        fullAddress || "",
        officerName,
        officerDesignation || "Training & Placement Officer",
        emailLower,
        officerMobile || contactNumber || "",
      ]
    );
    // Seed default departments for the new college
    const collegeId = cRes.rows[0].id;
    await client.query(
      `INSERT INTO departments (college_id, name, code, degree_program, sub_admin_name, sub_admin_email)
       VALUES
       ($1, 'Computer Science & Engineering', 'CSE', 'B.Tech', $2, $3),
       ($1, 'Information Technology', 'IT', 'B.Tech', $2, $3)`,
      [collegeId, officerName, emailLower]
    );
    await client.query("COMMIT");
    const session = await buildUserSession(userRow);
    return res.status(201).json(session);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("College register error:", err);
    return res.status(500).json({ error: "Registration failed" });
  } finally {
    client.release();
  }
});

// POST /api/auth/register/student
router.post("/register/student", async (req, res: Response) => {
  const client = await pool.connect();
  try {
    const { fullName, email, mobile, password, departmentCode, passingYear } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "Full name, email and password are required" });
    }
    const emailLower = email.trim().toLowerCase();
    const existing = await client.query("SELECT id FROM users WHERE LOWER(email) = $1", [emailLower]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 10);
    const uRes = await client.query(
      `INSERT INTO users (role, email, mobile, password_hash, full_name)
       VALUES ('student', $1, $2, $3, $4) RETURNING *`,
      [emailLower, mobile || "", passwordHash, fullName]
    );
    const userRow = uRes.rows[0];
    await client.query(
      `INSERT INTO students (user_id, full_name, email, mobile, department_code, passing_year, cv_data, cv_completion)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 45)`,
      [
        userRow.id,
        fullName,
        emailLower,
        mobile || "",
        departmentCode || "CSE",
        Number(passingYear) || 2026,
        JSON.stringify({
          personal: { fullName, email: emailLower, mobile: mobile || "" },
          education: [],
          skills: [],
          projects: [],
          internships: [],
          certifications: [],
          achievements: [],
        }),
      ]
    );
    await client.query("COMMIT");
    const session = await buildUserSession(userRow);
    return res.status(201).json(session);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Student register error:", err);
    return res.status(500).json({ error: "Registration failed" });
  } finally {
    client.release();
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const q = await pool.query("SELECT * FROM users WHERE id = $1", [req.user!.userId]);
    if (q.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    const session = await buildUserSession(q.rows[0]);
    return res.json(session.user);
  } catch (err) {
    console.error("Auth me error:", err);
    return res.status(500).json({ error: "Failed to load user" });
  }
});

// POST /api/auth/change-password
router.post("/change-password", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Valid current and new password (min 6 chars) required" });
    }
    const q = await pool.query("SELECT * FROM users WHERE id = $1", [req.user!.userId]);
    if (q.rows.length === 0) return res.status(404).json({ error: "User not found" });
    const match = await bcrypt.compare(currentPassword, q.rows[0].password_hash);
    if (!match) return res.status(400).json({ error: "Current password is incorrect" });
    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, req.user!.userId]);
    return res.json({ updated: true });
  } catch (err) {
    console.error("Change password error:", err);
    return res.status(500).json({ error: "Failed to update password" });
  }
});

export default router;
