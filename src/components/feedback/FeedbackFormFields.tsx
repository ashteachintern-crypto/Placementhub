"use client";

import React from "react";
import { StatusBadge } from "@/components/ui";

export interface FeedbackQuestionItem {
  id?: string;
  order?: number;
  text: string;
  type: "multiple_choice" | "checkboxes" | "rating" | "long_answer" | string;
  required?: boolean;
  options?: string[];
}

export function isFeedbackAnswerMissing(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "string") return value.trim().length === 0;
  return false;
}

export function findFirstMissingRequiredQuestion(
  questions: FeedbackQuestionItem[],
  answers: Record<string, any>
): { index: number; text: string } | null {
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    if (!q?.required) continue;
    const val = (q.id ? answers[q.id] : undefined) ?? answers[`q${i + 1}`];
    if (isFeedbackAnswerMissing(val)) {
      return { index: i + 1, text: q.text || `Question ${i + 1}` };
    }
  }
  return null;
}

export function FeedbackFormFields({
  questions,
  answers,
  onChange,
  readOnly = false,
}: {
  questions: FeedbackQuestionItem[];
  answers: Record<string, any>;
  onChange?: (next: Record<string, any>) => void;
  readOnly?: boolean;
}) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-[#D8E3F0] text-xs text-slate-400 text-center">
        No questions added to this form yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((q, idx) => {
        const key = q.id || `q${idx + 1}`;
        const val = answers?.[key] ?? answers?.[`q${idx + 1}`];
        return (
          <div key={key} className="space-y-2 text-xs">
            <label className="block font-bold text-slate-800">
              {idx + 1}. {q.text} {q.required && <span className="text-rose-500">*</span>}
            </label>

            {q.type === "multiple_choice" && (
              <div className="flex flex-wrap gap-3">
                {(q.options || []).map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
                      val === opt
                        ? "border-[#0756D9] bg-[#DCEBFC]/50 text-[#0756D9] font-semibold"
                        : "border-[#D8E3F0] bg-white text-slate-700"
                    } ${readOnly ? "cursor-default" : "cursor-pointer hover:bg-slate-50"}`}
                  >
                    <input
                      type="radio"
                      name={key}
                      disabled={readOnly}
                      checked={val === opt}
                      onChange={() => onChange?.({ ...answers, [key]: opt })}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === "checkboxes" && (
              <div className="flex flex-wrap gap-3">
                {(q.options || []).map((opt) => {
                  const arr: string[] = Array.isArray(val) ? val : [];
                  const checked = arr.includes(opt);
                  return (
                    <label
                      key={opt}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
                        checked
                          ? "border-[#0756D9] bg-[#DCEBFC]/50 text-[#0756D9] font-semibold"
                          : "border-[#D8E3F0] bg-white text-slate-700"
                      } ${readOnly ? "cursor-default" : "cursor-pointer hover:bg-slate-50"}`}
                    >
                      <input
                        type="checkbox"
                        disabled={readOnly}
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked ? [...arr, opt] : arr.filter((x) => x !== opt);
                          onChange?.({ ...answers, [key]: next });
                        }}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.type === "rating" && (
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    disabled={readOnly}
                    onClick={() => onChange?.({ ...answers, [key]: star })}
                    className={`text-xl transition ${Number(val || 0) >= star ? "text-amber-400" : "text-slate-300"} ${
                      readOnly ? "cursor-default" : "hover:scale-110"
                    }`}
                  >
                    ★
                  </button>
                ))}
                {Number(val || 0) > 0 && (
                  <span className="ml-2 text-[11px] font-semibold text-slate-600">{val} / 5</span>
                )}
              </div>
            )}

            {q.type === "long_answer" && (
              <textarea
                rows={3}
                disabled={readOnly}
                value={typeof val === "string" ? val : ""}
                onChange={(e) => onChange?.({ ...answers, [key]: e.target.value })}
                placeholder="Share your feedback..."
                className="w-full px-3 py-2 rounded-xl border border-[#D8E3F0] disabled:bg-slate-50"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function FeedbackResponseDetailContent({
  questions,
  response,
}: {
  questions: FeedbackQuestionItem[];
  response: any;
}) {
  const ans: Record<string, any> = response?.answers || {};
  return (
    <div className="space-y-3 text-xs text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D8E3F0]">
        <div className="flex items-center gap-2">
          <span className="text-[#64748B]">Submitted:</span>
          <span className="font-medium text-[#14233B]">
            {response?.submitted_at
              ? new Date(response.submitted_at).toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "–"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {response?.form_title && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FD] text-[#0756D9] font-semibold">
              {response.form_title}
            </span>
          )}
          {response?.overall_experience && <StatusBadge status={response.overall_experience} />}
        </div>
      </div>

      {questions.length > 0 ? (
        <div className="space-y-2.5">
          {questions.map((q, idx) => {
            let val = (q.id ? ans[q.id] : undefined) ?? ans[`q${idx + 1}`];
            if (val === undefined || val === null || val === "") {
              if (q.type === "multiple_choice") val = response?.overall_experience;
              else if (q.type === "rating") val = response?.difficulty_rating;
            }
            const display = Array.isArray(val)
              ? val.length > 0
                ? val.join(", ")
                : "–"
              : q.type === "rating" && val !== undefined && val !== null && val !== ""
                ? `${val} / 5 ★`
                : String(val ?? "–");
            return (
              <div key={q.id || idx} className="p-3 rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] space-y-1">
                <div className="font-semibold text-[#14233B]">
                  Q{idx + 1}. {q.text}
                </div>
                <div className="text-slate-700">{display}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <div>
            <strong>Overall Experience:</strong> {response?.overall_experience || "–"}
          </div>
          <div>
            <strong>Rating:</strong> {response?.difficulty_rating ? `${response.difficulty_rating} / 5 ★` : "–"}
          </div>
          {Object.entries(ans).map(([k, v]) => (
            <div key={k}>
              <strong>{k}:</strong> {Array.isArray(v) ? v.join(", ") : String(v ?? "–")}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
