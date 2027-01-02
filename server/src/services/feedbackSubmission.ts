import { metric } from "@vercel/functions";
import { pool } from "../db/pool";

export type FeedbackResponderType = "student" | "company";

interface SubmitFeedbackParams {
  formId: number;
  responderType: FeedbackResponderType;
  actorId: number;
  answers: Record<string, any>;
}

interface SubmitFeedbackResult {
  ok: true;
  response: any;
}

interface SubmitFeedbackError {
  ok: false;
  status: number;
  error: string;
}

function isAnswerProvided(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "string") return value.trim().length > 0;
  return true;
}

function extractSummaryFields(questions: any[], answers: Record<string, any>) {
  const safeAnswers = answers && typeof answers === "object" ? answers : {};
  const qList = Array.isArray(questions) ? questions : [];

  const mcQ = qList.find((q) => q?.type === "multiple_choice") || qList[0];
  let rawExp =
    (mcQ?.id ? safeAnswers[mcQ.id] : undefined) ??
    safeAnswers.q1 ??
    Object.values(safeAnswers).find((v) => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 50);

  if (Array.isArray(rawExp)) {
    rawExp = rawExp[0];
  }
  const overallExperience =
    (typeof rawExp === "string" && rawExp.trim() ? rawExp.trim().slice(0, 50) : null) || "Submitted";

  const rateQ = qList.find((q) => q?.type === "rating") || qList[2];
  const rawRating = (rateQ?.id ? safeAnswers[rateQ.id] : undefined) ?? safeAnswers.q3;
  const parsedRating = Number(rawRating);
  const difficultyRating =
    rawRating !== undefined && rawRating !== null && rawRating !== "" && Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
      ? Math.round(parsedRating)
      : null;

  return { overallExperience, difficultyRating, safeAnswers };
}

/**
 * Validates form publish state, assignment, required questions, and persists a student/company response.
 */
export async function submitAssignedFeedbackResponse({
  formId,
  responderType,
  actorId,
  answers,
}: SubmitFeedbackParams): Promise<SubmitFeedbackResult | SubmitFeedbackError> {
  if (!Number.isInteger(formId) || formId <= 0) {
    return { ok: false, status: 400, error: "Invalid feedback form ID" };
  }

  try {
    const formRes = await pool.query(
      `SELECT id, college_id, title, status, questions, one_response_per_student
       FROM feedback_forms
       WHERE id = $1`,
      [formId]
    );
    if (formRes.rows.length === 0) {
      return { ok: false, status: 404, error: "Feedback form not found" };
    }
    const form = formRes.rows[0];
    if (form.status !== "Published") {
      return { ok: false, status: 400, error: "This feedback form is closed or no longer accepting responses" };
    }

    const isStudent = responderType === "student";
    const idColumn = isStudent ? "student_id" : "company_id";

    const assignRes = await pool.query(
      `SELECT id FROM feedback_assignments WHERE form_id = $1 AND ${idColumn} = $2 LIMIT 1`,
      [formId, actorId]
    );
    if (assignRes.rows.length === 0) {
      return { ok: false, status: 403, error: "You are not assigned to this feedback form" };
    }

    if (form.one_response_per_student) {
      const existing = await pool.query(
        `SELECT id FROM feedback_responses WHERE form_id = $1 AND ${idColumn} = $2 LIMIT 1`,
        [formId, actorId]
      );
      if (existing.rows.length > 0) {
        return { ok: false, status: 400, error: "You have already submitted a response for this feedback form" };
      }
    }

    const questions: any[] = Array.isArray(form.questions) ? form.questions : [];
    const safeAnswers = answers && typeof answers === "object" ? answers : {};
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (q?.required) {
        const val = q.id ? safeAnswers[q.id] : safeAnswers[`q${i + 1}`];
        if (!isAnswerProvided(val)) {
          return {
            ok: false,
            status: 400,
            error: `Please answer required question ${i + 1}: ${q.text || "Feedback question"}`,
          };
        }
      }
    }

    const { overallExperience, difficultyRating } = extractSummaryFields(questions, safeAnswers);

    const conflictTarget = isStudent
      ? "(form_id, student_id) WHERE student_id IS NOT NULL"
      : "(form_id, company_id) WHERE company_id IS NOT NULL";

    const ins = await pool.query(
      `INSERT INTO feedback_responses (form_id, ${idColumn}, responder_type, answers, overall_experience, difficulty_rating)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)
       ON CONFLICT ${conflictTarget}
       DO UPDATE SET answers = $4::jsonb, overall_experience = $5, difficulty_rating = $6, submitted_at = NOW()
       RETURNING *`,
      [formId, actorId, responderType, JSON.stringify(safeAnswers), overallExperience, difficultyRating]
    );

    if (form.college_id) {
      const [colRes, actorRes] = await Promise.all([
        pool.query("SELECT user_id FROM colleges WHERE id = $1", [form.college_id]),
        pool.query(
          isStudent ? "SELECT full_name AS label FROM students WHERE id = $1" : "SELECT company_name AS label FROM companies WHERE id = $1",
          [actorId]
        ),
      ]);
      const collegeUserId = colRes.rows[0]?.user_id;
      const actorName = actorRes.rows[0]?.label || (isStudent ? "A student" : "A company");
      if (collegeUserId) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, category, link_url)
           VALUES ($1, 'Feedback Submitted', $2, 'feedback', '/college/feedback')`,
          [collegeUserId, `${actorName} (${isStudent ? "Student" : "Company"}) submitted "${form.title}".`]
        );
      }
    }

    metric("feedback.response_submitted", 1, { outcome: "success", role: responderType });
    return { ok: true, response: ins.rows[0] };
  } catch (err) {
    metric("feedback.response_submitted", 1, { outcome: "error", role: responderType });
    throw err;
  }
}
