import fs from "fs";
import path from "path";
import { pool } from "./pool";

const DEMO_USER_EMAILS = [
  "tpo@abcit.ac.in",
  "tpo@rgpv.ac.in",
  "tpo@sit.ac.in",
  "tpo@bec.ac.in",
  "official@abctechnologies.com",
  "hr@technova.io",
  "talent@brightpath.in",
  "hiring@datacore.io",
  "careers@innotech.com",
  "jobs@cloudedge.in",
  "hr@xyzsolutions.com",
  "campus@lmninfotech.com",
  "demo.student@example.com",
  "new.student@example.com",
  "aditi.sharma@abcit.ac.in",
  "rohan.verma@abcit.ac.in",
  "priya.nair@abcit.ac.in",
  "vivek.singh@abcit.ac.in",
  "sneha.patil@abcit.ac.in",
  "riya.mehta@abcit.ac.in",
  "kunal.verma@rgpv.ac.in",
  "sneha.kapoor@abcit.ac.in",
  "aditya.nair@sit.ac.in",
  "kunal.deshmukh@example.com",
  "neha.kapoor@example.com",
];

export async function runSchema() {
  const candidates = [
    path.join(__dirname, "schema.sql"),
    path.join(process.cwd(), "server", "src", "db", "schema.sql"),
    path.join(process.cwd(), "src", "db", "schema.sql"),
  ];
  const schemaPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!schemaPath) {
    throw new Error(`Unable to locate schema.sql. Checked: ${candidates.join(", ")}`);
  }
  const sql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(sql);
}

/**
 * Removes legacy auto-seeded demo accounts & sample records once per database
 * without deleting any real accounts created by users.
 */
async function purgeDemoSeedOnce() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key VARCHAR(100) PRIMARY KEY,
      value TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const doneRes = await pool.query("SELECT value FROM app_meta WHERE key = 'demo_purged_v1'");
  if (doneRes.rows.length > 0) return;

  const nonDemoRes = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM users WHERE LOWER(email) != ALL($1::text[])`,
    [DEMO_USER_EMAILS]
  );

  if (nonDemoRes.rows[0].cnt === 0) {
    // Only pre-seeded demo users exist — truncate all demo data cleanly
    await pool.query(`
      TRUNCATE notifications,
               saved_filters,
               shortlists,
               interview_round_candidates,
               interview_rounds,
               interview_drives,
               direct_feedbacks,
               feedback_responses,
               feedback_assignments,
               feedback_forms,
               messages,
               conversation_participants,
               conversations,
               interviews,
               meeting_attendance,
               meetings,
               applications,
               placement_requests,
               college_join_requests,
               students,
               companies,
               departments,
               colleges,
               users
      RESTART IDENTITY CASCADE
    `);
  } else {
    // Preserve real user accounts while deleting strictly the seeded demo accounts & data
    await pool.query(`DELETE FROM users WHERE LOWER(email) = ANY($1::text[])`, [DEMO_USER_EMAILS]);
    await pool.query(
      `DELETE FROM conversations c
       WHERE NOT EXISTS (SELECT 1 FROM conversation_participants cp WHERE cp.conversation_id = c.id)`
    );
    await pool.query(
      `DELETE FROM meetings m
       WHERE m.organizer_college_id IS NULL AND m.organizer_company_id IS NULL`
    );
  }

  await pool.query(
    `INSERT INTO app_meta (key, value) VALUES ('demo_purged_v1', 'true')
     ON CONFLICT (key) DO UPDATE SET value = 'true', updated_at = NOW()`
  );
}

export async function ensureDbReady() {
  await runSchema();
  await purgeDemoSeedOnce();
}

if (require.main === module) {
  ensureDbReady()
    .then(() => {
      console.log("Database schema verified (clean non-seeded mode).");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Database initialization failed:", err);
      process.exit(1);
    });
}
