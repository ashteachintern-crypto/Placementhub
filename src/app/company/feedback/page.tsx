"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, Building2, GraduationCap, Users, Send, CheckCircle2, Info, MessageSquarePlus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StatusBadge, useToast } from "@/components/ui";

export default function CompanyFeedbackPage() {
  const { toast } = useToast();
  const [mainTab, setMainTab] = useState<"give" | "forms" | "received">("give");
  const [data, setData] = useState<any>({
    pendingForms: [],
    submittedForms: [],
    sentDirectFeedbacks: [],
    responses: [],
    colleges: [],
    students: [],
  });

  // Give direct feedback form (Company -> College &/or Student)
  const [targetScope, setTargetScope] = useState<"both" | "college" | "student">("both");
  const [targetCollegeId, setTargetCollegeId] = useState("");
  const [targetStudentId, setTargetStudentId] = useState("");
  const [category, setCategory] = useState("Interview & Candidate Feedback");
  const [overallExperience, setOverallExperience] = useState("Excellent");
  const [rating, setRating] = useState(5);
  const [areas, setAreas] = useState<string[]>(["Technical", "Communication"]);
  const [comments, setComments] = useState("");

  // College assigned forms state
  const [formSubTab, setFormSubTab] = useState<"pending" | "submitted">("pending");
  const [selectedForm, setSelectedForm] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/company/feedback");
      setData(res);
      if (res.colleges?.[0] && !targetCollegeId) setTargetCollegeId(String(res.colleges[0].id));
      if (res.students?.[0] && !targetStudentId) setTargetStudentId(String(res.students[0].id));
      setSelectedForm((prev: any) => prev || res.pendingForms?.[0] || res.submittedForms?.[0] || null);
    } catch (e: any) {
      toast(e.message || "Failed to load feedback", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/company/feedback/direct", {
        method: "POST",
        body: JSON.stringify({
          targetScope,
          targetCollegeId,
          targetStudentId: targetScope === "college" ? null : targetStudentId || null,
          category,
          overallExperience,
          rating,
          areas,
          comments,
        }),
      });
      toast("Feedback sent to College & Student!");
      setComments("");
      load();
    } catch (err: any) {
      toast(err.message || "Failed to send feedback", "error");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm) return;
    try {
      await apiFetch(`/company/feedback/${selectedForm.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      toast("College feedback form submitted!");
      setSelectedForm(null);
      setAnswers({});
      load();
    } catch (err: any) {
      toast(err.message || "Failed to submit form", "error");
    }
  };

  const collegeStudents = (data.students || []).filter(
    (s: any) => !targetCollegeId || String(s.college_id) === String(targetCollegeId)
  );
  const formsList = formSubTab === "pending" ? data.pendingForms || [] : data.submittedForms || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="ph-breadcrumb">Company Panel / Feedback</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Star className="w-6 h-6 text-[#0756D9]" />
          <h1 className="ph-page-title">Feedback (Colleges &amp; Students)</h1>
        </div>
        <p className="text-[14px] text-[#64748B] mt-1">
          Give feedback to Colleges and Students, fill feedback forms assigned by Colleges, and review candidate feedback.
        </p>
      </div>

      {/* Main Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setMainTab("give")}
          className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border inline-flex items-center gap-1.5 transition ${
            mainTab === "give" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
          }`}
        >
          <MessageSquarePlus className="w-4 h-4" /> Give Feedback to College / Student
        </button>
        <button
          onClick={() => setMainTab("forms")}
          className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border inline-flex items-center gap-1.5 transition ${
            mainTab === "forms" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
          }`}
        >
          <Building2 className="w-4 h-4" /> College Feedback Forms ({(data.pendingForms || []).length} Pending)
        </button>
        <button
          onClick={() => setMainTab("received")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 ${
            mainTab === "received" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-700 border-[#D8E3F0]"
          }`}
        >
          <GraduationCap className="w-4 h-4" /> Student Feedback Received ({(data.responses || []).length})
        </button>
      </div>

      {mainTab === "give" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleDirectSubmit} className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-4 text-xs">
            <h2 className="text-base font-bold text-[#14233B]">Send Feedback to College &amp; Student</h2>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Who should receive this feedback? *</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { key: "both", label: "Both College & Student", icon: <Users className="w-3.5 h-3.5" /> },
                    { key: "college", label: "College Only", icon: <Building2 className="w-3.5 h-3.5" /> },
                    { key: "student", label: "Student Only", icon: <GraduationCap className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTargetScope(opt.key)}
                    className={`px-2.5 py-2 rounded-xl border font-semibold flex items-center justify-center gap-1.5 text-center ${
                      targetScope === opt.key
                        ? "bg-[#DCEBFC]/60 border-[#0756D9] text-[#0756D9]"
                        : "bg-white border-[#D8E3F0] text-slate-600"
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select College *</label>
                <select
                  required
                  value={targetCollegeId}
                  onChange={(e) => setTargetCollegeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white"
                >
                  {(data.colleges || []).map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.college_name} ({c.college_code})
                    </option>
                  ))}
                </select>
              </div>
              {targetScope !== "college" && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Student</label>
                  <select
                    value={targetStudentId}
                    onChange={(e) => setTargetStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white"
                  >
                    <option value="">All Students in College</option>
                    {collegeStudents.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.enrollment_no})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white">
                  <option>Interview &amp; Candidate Feedback</option>
                  <option>Campus Drive Feedback</option>
                  <option>Technical Assessment Review</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Overall Experience</label>
                <select value={overallExperience} onChange={(e) => setOverallExperience(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white">
                  <option>Excellent</option>
                  <option>Good</option>
                  <option>Average</option>
                  <option>Poor</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Rating</label>
                <div className="flex items-center gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-xl ${rating >= star ? "text-amber-400" : "text-slate-300"}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Evaluation Areas</label>
              <div className="flex flex-wrap gap-2">
                {["Technical", "Aptitude", "Problem Solving", "Communication", "System Design", "Coordination"].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAreas((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))}
                    className={`px-3 py-1 rounded-lg border font-medium ${
                      areas.includes(a) ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-600 border-[#D8E3F0]"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Feedback &amp; Suggestions *</label>
              <textarea
                required
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Share performance insights, strengths, and areas of improvement..."
                className="w-full px-3 py-2 rounded-xl border border-[#D8E3F0]"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white font-semibold inline-flex items-center gap-1.5">
                <Send className="w-4 h-4" /> Submit Feedback
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-3">
            <h2 className="text-base font-bold text-[#14233B]">Feedback Sent to Colleges &amp; Students</h2>
            {(data.sentDirectFeedbacks || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No feedback sent yet.</p>
            ) : (
              (data.sentDirectFeedbacks || []).map((df: any) => (
                <div key={df.id} className="p-4 rounded-xl border border-[#D8E3F0] bg-slate-50/50 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#14233B]">
                      {df.college_name}
                      {df.student_name ? ` → ${df.student_name}` : ""}
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={df.overall_experience} />
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">★ {df.rating}/5</span>
                    </div>
                  </div>
                  <p className="text-slate-700 bg-white p-3 rounded-lg border border-[#D8E3F0]">{df.comments}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {mainTab === "forms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-4 space-y-4 h-fit">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setFormSubTab("pending");
                  if (data.pendingForms?.[0]) {
                    setSelectedForm(data.pendingForms[0]);
                    setAnswers({});
                  }
                }}
                className={`py-2 rounded-xl text-xs font-semibold border ${
                  formSubTab === "pending" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-600 border-[#D8E3F0]"
                }`}
              >
                Pending ({(data.pendingForms || []).length})
              </button>
              <button
                onClick={() => {
                  setFormSubTab("submitted");
                  if (data.submittedForms?.[0]) {
                    setSelectedForm(data.submittedForms[0]);
                    setAnswers(data.submittedForms[0].submitted_answers || {});
                  }
                }}
                className={`py-2 rounded-xl text-xs font-semibold border ${
                  formSubTab === "submitted" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-600 border-[#D8E3F0]"
                }`}
              >
                Submitted ({(data.submittedForms || []).length})
              </button>
            </div>
            <div className="space-y-2.5">
              {formsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No college forms in this tab.</p>
              ) : (
                formsList.map((f: any) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setSelectedForm(f);
                      setAnswers(f.submitted_answers || {});
                    }}
                    className={`w-full p-3.5 rounded-xl border text-left transition ${
                      selectedForm?.id === f.id ? "border-blue-400 bg-[#DCEBFC]/40" : "border-[#D8E3F0] hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#14233B]">{f.college_name}</span>
                      <StatusBadge status={f.response_id ? "Submitted" : "Pending"} />
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-1">{f.title}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6">
            {selectedForm ? (
              <form onSubmit={handleFormSubmit} className="space-y-5">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-bold text-[#14233B]">{selectedForm.title}</h2>
                  <div className="mt-2 p-3 rounded-xl bg-[#DCEBFC]/60 text-xs text-blue-800 flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#0756D9] shrink-0" />
                    {selectedForm.description}
                  </div>
                </div>

                {(selectedForm.questions || []).map((q: any, idx: number) => {
                  const isReadOnly = Boolean(selectedForm.response_id);
                  const val = (selectedForm.submitted_answers || answers)[q.id];
                  return (
                    <div key={q.id} className="space-y-2 text-xs">
                      <label className="block font-bold text-slate-800">
                        {idx + 1}. {q.text} {q.required && <span className="text-rose-500">*</span>}
                      </label>
                      {q.type === "multiple_choice" && (
                        <div className="flex flex-wrap gap-4">
                          {(q.options || []).map((opt: string) => (
                            <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name={q.id}
                                disabled={isReadOnly}
                                checked={val === opt}
                                onChange={() => setAnswers({ ...answers, [q.id]: opt })}
                              />
                              {opt}
                            </label>
                          ))}
                        </div>
                      )}
                      {q.type === "checkboxes" && (
                        <div className="flex flex-wrap gap-4">
                          {(q.options || []).map((opt: string) => {
                            const arr: string[] = Array.isArray(val) ? val : [];
                            return (
                              <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={isReadOnly}
                                  checked={arr.includes(opt)}
                                  onChange={(e) => {
                                    const next = e.target.checked ? [...arr, opt] : arr.filter((x) => x !== opt);
                                    setAnswers({ ...answers, [q.id]: next });
                                  }}
                                />
                                {opt}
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
                              disabled={isReadOnly}
                              onClick={() => setAnswers({ ...answers, [q.id]: star })}
                              className={`text-xl ${Number(val || 0) >= star ? "text-amber-400" : "text-slate-300"}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      )}
                      {q.type === "long_answer" && (
                        <textarea
                          rows={3}
                          disabled={isReadOnly}
                          value={val || ""}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          placeholder="Share your feedback..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8E3F0] disabled:bg-slate-50"
                        />
                      )}
                    </div>
                  );
                })}

                {!selectedForm.response_id ? (
                  <div className="flex justify-end">
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0756D9] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                      <Send className="w-4 h-4" /> Submit College Form
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Submitted on{" "}
                    {new Date(selectedForm.submitted_at).toLocaleDateString("en-GB")}
                  </div>
                )}
              </form>
            ) : (
              <p className="text-xs text-slate-400 py-8 text-center">Select a college feedback form to fill or inspect.</p>
            )}
          </div>
        </div>
      )}

      {mainTab === "received" && (
        <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 space-y-4">
          {(data.responses || []).length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No student feedback responses linked to your company yet.</p>
          ) : (
            <div className="space-y-3">
              {(data.responses || []).map((r: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-[#D8E3F0] bg-slate-50/50 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#14233B]">
                      <Building2 className="w-4 h-4 text-[#0756D9]" />
                      {r.title} • {r.college_name}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.overall_experience || "Good"} />
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold">
                        Difficulty: {r.difficulty_rating}/5
                      </span>
                    </div>
                  </div>
                  <div className="text-slate-600">
                    <strong>Student:</strong> {r.student_name} ({r.department_code})
                  </div>
                  {r.answers?.q4 && (
                    <p className="text-slate-700 bg-white p-3 rounded-lg border border-[#D8E3F0]">{r.answers.q4}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
