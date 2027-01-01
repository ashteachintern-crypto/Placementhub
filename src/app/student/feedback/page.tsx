"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, Send, CheckCircle2, Info, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CollegeGateCard, StatusBadge, useToast } from "@/components/ui";

export default function StudentFeedbackPage() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);
  const [connected, setConnected] = useState(true);
  const [latestJoinRequest, setLatestJoinRequest] = useState<any>(null);
  const [tab, setTab] = useState<"pending" | "submitted" | "received">("pending");
  const [pending, setPending] = useState<any[]>([]);
  const [submitted, setSubmitted] = useState<any[]>([]);
  const [receivedFeedback, setReceivedFeedback] = useState<any[]>([]);
  const [selectedForm, setSelectedForm] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<{
        connected?: boolean;
        latestJoinRequest?: any;
        pending: any[];
        submitted: any[];
        receivedFeedback: any[];
      }>("/student/feedback");
      setConnected(Boolean(res.connected));
      setLatestJoinRequest(res.latestJoinRequest || null);
      setPending(res.pending || []);
      setSubmitted(res.submitted || []);
      setReceivedFeedback(res.receivedFeedback || []);
      setSelectedForm((prev: any) => prev || res.pending?.[0] || res.submitted?.[0] || null);
    } catch (err: any) {
      toast(err.message || "Failed to load feedback forms", "error");
    } finally {
      setLoaded(true);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const activeList = tab === "pending" ? pending : submitted;

  const handleSelect = (f: any) => {
    setSelectedForm(f);
    setAnswers(f.submitted_answers || {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm) return;
    try {
      await apiFetch(`/student/feedback/${selectedForm.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      toast("Feedback submitted! Thank you.");
      setSelectedForm(null);
      setAnswers({});
      load();
    } catch (err: any) {
      toast(err.message || "Submission failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="ph-breadcrumb">Student Panel / Feedback</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Star className="w-6 h-6 text-[#0756D9]" />
          <h1 className="ph-page-title">Feedback</h1>
        </div>
        <p className="text-[14px] text-[#64748B] mt-1">
          Submit interview feedback forms and view performance feedback from companies and your college.
        </p>
      </div>

      {!loaded ? (
        <div className="p-8 text-[14px] text-[#64748B]">Loading feedback...</div>
      ) : !connected ? (
        <CollegeGateCard latestJoinRequest={latestJoinRequest} featureLabel="feedback forms and reviews" />
      ) : (
        <>
          {/* Top Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 whitespace-nowrap">
        <button
          onClick={() => {
            setTab("pending");
            if (pending[0]) handleSelect(pending[0]);
          }}
          className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border transition shrink-0 ${
            tab === "pending" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
          }`}
        >
          Pending Feedback ({pending.length})
        </button>
        <button
          onClick={() => {
            setTab("submitted");
            if (submitted[0]) handleSelect(submitted[0]);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border shrink-0 ${
            tab === "submitted" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-600 border-[#D8E3F0]"
          }`}
        >
          Submitted ({submitted.length})
        </button>
        <button
          onClick={() => setTab("received")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border shrink-0 ${
            tab === "received" ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-white text-slate-600 border-[#D8E3F0]"
          }`}
        >
          From Companies &amp; College ({receivedFeedback.length})
        </button>
      </div>

      {tab === "received" ? (
        <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-3">
          {receivedFeedback.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No direct feedback from companies or college yet.</p>
          ) : (
            receivedFeedback.map((df) => (
              <div key={df.id} className="p-4 rounded-xl border border-[#D8E3F0] bg-slate-50/50 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-[#14233B]">
                    <Building2 className="w-4 h-4 text-[#0756D9]" />
                    {df.sender_role === "company"
                      ? df.sender_company_name
                      : df.sender_college_name || "Placement Cell"}{" "}
                    • {df.category}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={df.overall_experience} />
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">★ {df.rating}/5</span>
                  </div>
                </div>
                <p className="text-slate-700 bg-white p-3 rounded-lg border border-[#D8E3F0]">{df.comments}</p>
                {Array.isArray(df.areas) && df.areas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {df.areas.map((a: string) => (
                      <span key={a} className="px-2 py-0.5 rounded bg-[#DCEBFC]/60 text-[#0756D9] text-[10px] font-medium">
                        {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-4 space-y-2.5 h-fit">
            {activeList.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No forms in this tab.</p>
            ) : (
              activeList.map((f) => (
                <button
                  key={f.id}
                  onClick={() => handleSelect(f)}
                  className={`w-full p-3.5 rounded-xl border text-left transition ${
                    selectedForm?.id === f.id ? "border-blue-400 bg-[#DCEBFC]/40" : "border-[#D8E3F0] hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[#14233B]">{f.target_company_name || f.title}</span>
                    <StatusBadge status={tab === "pending" ? "Pending" : "Submitted"} />
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1">{f.title}</div>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6">
            {selectedForm ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-bold text-[#14233B]">{selectedForm.title}</h2>
                  <div className="mt-2 p-3 rounded-xl bg-[#DCEBFC]/60 text-xs text-blue-800 flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#0756D9] shrink-0" />
                    {selectedForm.description || "Share your honest feedback about the process."}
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
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" /> Submit Feedback
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold pt-2">
                    <CheckCircle2 className="w-4 h-4" /> Submitted on{" "}
                    {new Date(selectedForm.submitted_at).toLocaleDateString("en-GB")}
                  </div>
                )}
              </form>
            ) : (
              <p className="text-xs text-slate-400 py-8 text-center">Select a feedback form from the left to view or submit.</p>
            )}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
