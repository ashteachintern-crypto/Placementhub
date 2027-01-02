"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, Send, CheckCircle2, Info, Building2, Calendar } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CollegeGateCard, StatusBadge, useToast } from "@/components/ui";
import {
  FeedbackFormFields,
  findFirstMissingRequiredQuestion,
} from "@/components/feedback/FeedbackFormFields";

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
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    async (preferredTab?: "pending" | "submitted", preferredFormId?: number) => {
      try {
        const res = await apiFetch<{
          connected?: boolean;
          latestJoinRequest?: any;
          pending: any[];
          submitted: any[];
          receivedFeedback: any[];
        }>("/student/feedback");
        const nextPending = res.pending || [];
        const nextSubmitted = res.submitted || [];
        setConnected(Boolean(res.connected));
        setLatestJoinRequest(res.latestJoinRequest || null);
        setPending(nextPending);
        setSubmitted(nextSubmitted);
        setReceivedFeedback(res.receivedFeedback || []);

        if (preferredFormId) {
          const found =
            nextSubmitted.find((f) => f.id === preferredFormId) ||
            nextPending.find((f) => f.id === preferredFormId);
          if (found) {
            setSelectedForm(found);
            setAnswers(found.submitted_answers || {});
            return;
          }
        }

        const listForTab = preferredTab === "submitted" ? nextSubmitted : nextPending;
        setSelectedForm((prev: any) => {
          if (prev) {
            const refreshed =
              nextPending.find((f) => f.id === prev.id) ||
              nextSubmitted.find((f) => f.id === prev.id);
            if (refreshed) return refreshed;
          }
          return listForTab[0] || nextPending[0] || nextSubmitted[0] || null;
        });
      } catch (err: any) {
        toast(err.message || "Failed to load feedback forms", "error");
      } finally {
        setLoaded(true);
      }
    },
    [toast]
  );

  useEffect(() => {
    load();
  }, [load]);

  const activeList = tab === "pending" ? pending : submitted;

  const handleSelect = (f: any) => {
    setSelectedForm(f);
    setAnswers(f?.submitted_answers || {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm || submitting) return;

    const missing = findFirstMissingRequiredQuestion(selectedForm.questions || [], answers);
    if (missing) {
      toast(`Please answer required question ${missing.index}: ${missing.text}`, "error");
      return;
    }

    const submittedId = selectedForm.id;
    setSubmitting(true);
    try {
      await apiFetch(`/student/feedback/${submittedId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      toast("Feedback submitted! Thank you.");
      setAnswers({});
      const nextTab = pending.length <= 1 ? "submitted" : "pending";
      if (pending.length <= 1) setTab("submitted");
      await load(nextTab, pending.length <= 1 ? submittedId : undefined);
    } catch (err: any) {
      toast(err.message || "Submission failed", "error");
    } finally {
      setSubmitting(false);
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
          Submit feedback forms published by your college and view performance feedback from companies and your college.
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
                handleSelect(pending[0] || null);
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
                handleSelect(submitted[0] || null);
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
                        <span className="font-bold text-xs text-[#14233B]">{f.title}</span>
                        <StatusBadge status={f.response_id ? "Submitted" : "Pending"} />
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-1">
                        {f.college_name ? `${f.college_name} • ` : ""}
                        {f.target_company_name || f.form_type || "Feedback Form"}
                      </div>
                      {f.deadline && (
                        <div className="text-[10px] text-amber-700 font-medium mt-1 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Due: {new Date(f.deadline).toLocaleDateString("en-GB")}
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>

              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6">
                {selectedForm ? (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="border-b border-slate-100 pb-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold text-[#14233B]">{selectedForm.title}</h2>
                        <StatusBadge status={selectedForm.response_id ? "Submitted" : "Pending"} />
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B]">
                        {selectedForm.college_name && <span>From: {selectedForm.college_name}</span>}
                        {selectedForm.form_type && <span>Type: {selectedForm.form_type}</span>}
                        {selectedForm.deadline && (
                          <span>Deadline: {new Date(selectedForm.deadline).toLocaleDateString("en-GB")}</span>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-[#DCEBFC]/60 text-xs text-blue-800 flex items-center gap-2">
                        <Info className="w-4 h-4 text-[#0756D9] shrink-0" />
                        {selectedForm.description || "Share your honest feedback about the process."}
                      </div>
                    </div>

                    <FeedbackFormFields
                      questions={selectedForm.questions || []}
                      answers={selectedForm.response_id ? selectedForm.submitted_answers || {} : answers}
                      onChange={setAnswers}
                      readOnly={Boolean(selectedForm.response_id)}
                    />

                    {!selectedForm.response_id ? (
                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-5 py-2.5 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Send className="w-4 h-4" /> {submitting ? "Submitting..." : "Submit Feedback"}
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
