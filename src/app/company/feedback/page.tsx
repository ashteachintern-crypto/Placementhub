"use client";

import React, { useEffect, useState } from "react";
import { Star, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StatusBadge, useToast } from "@/components/ui";

export default function CompanyFeedbackPage() {
  const { toast } = useToast();
  const [responses, setResponses] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<{ responses: any[] }>("/company/feedback")
      .then((res) => setResponses(res.responses || []))
      .catch((e) => toast(e.message || "Failed to load feedback", "error"));
  }, [toast]);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-slate-500">Company Panel / Feedback</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Star className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">Candidate &amp; Campus Feedback</h1>
        </div>
        <p className="text-sm text-slate-500">
          Review interview feedback submitted by students and partner colleges.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        {responses.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No feedback responses linked to your company yet.</p>
        ) : (
          <div className="space-y-3">
            {responses.map((r, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Building2 className="w-4 h-4 text-blue-600" />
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
                  <p className="text-slate-700 bg-white p-3 rounded-lg border border-slate-200">{r.answers.q4}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
