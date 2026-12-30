"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Search, CheckCircle2, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CollegeGateCard, Modal, StatusBadge, useToast } from "@/components/ui";

export default function StudentJobsPage() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);
  const [connected, setConnected] = useState(true);
  const [latestJoinRequest, setLatestJoinRequest] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [detailJob, setDetailJob] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/student/jobs");
      setConnected(Boolean(res.connected));
      setLatestJoinRequest(res.latestJoinRequest || null);
      setJobs(res.jobs || []);
    } catch (err: any) {
      toast(err.message || "Failed to load jobs", "error");
    } finally {
      setLoaded(true);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const apply = async (requestId: number) => {
    try {
      await apiFetch(`/student/jobs/${requestId}/apply`, { method: "POST" });
      toast("Application submitted!");
      setDetailJob(null);
      load();
    } catch (err: any) {
      toast(err.message || "Failed to apply", "error");
    }
  };

  if (!loaded) return <div className="p-8 text-sm text-slate-400">Loading opportunities...</div>;

  if (!connected) {
    return (
      <div className="space-y-6">
        <div>
          <div className="ph-breadcrumb">Student Panel / Available Opportunities</div>
          <h1 className="ph-page-title mt-1">Available Opportunities</h1>
          <p className="text-sm text-slate-500 mt-1">Explore approved company drives at your connected college.</p>
        </div>
        <CollegeGateCard latestJoinRequest={latestJoinRequest} featureLabel="available placement opportunities" />
      </div>
    );
  }

  const filtered = jobs.filter((j) =>
    `${j.job_title} ${j.company_name} ${(j.required_skills || []).join(" ")}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-slate-500">Student Panel / Job Portal</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Briefcase className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">Available Opportunities</h1>
        </div>
        <p className="text-sm text-slate-500">Explore approved company drives at your college and apply with one click.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search roles, companies, or skills..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((j) => (
          <div key={j.id} className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center">
                    {j.short_code || j.company_name.slice(0, 1)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{j.job_title}</h3>
                    <div className="text-xs text-slate-600">{j.company_name} • {j.hiring_mode}</div>
                  </div>
                </div>
                {j.application_status && <StatusBadge status={j.application_status} />}
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{j.job_description}</p>
              <div className="flex flex-wrap gap-1.5">
                {(j.required_skills || []).map((sk: string) => (
                  <span key={sk} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="font-bold text-slate-900">{j.package_ctc}</span>
                <span className="text-slate-400"> • Min CGPA {j.min_cgpa}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDetailJob(j)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700"
                >
                  Details
                </button>
                {j.application_id ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Applied
                  </span>
                ) : (
                  <button
                    onClick={() => apply(j.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    Apply Now
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(detailJob)}
        onClose={() => setDetailJob(null)}
        title={detailJob?.job_title || "Job Details"}
        subtitle={detailJob ? `${detailJob.company_name} • ${detailJob.package_ctc}` : ""}
        footer={
          detailJob && !detailJob.application_id && (
            <button onClick={() => apply(detailJob.id)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
              Apply for this Role
            </button>
          )
        }
      >
        {detailJob && (
          <div className="space-y-3 text-xs text-slate-700">
            <div><strong>Branches:</strong> {(detailJob.eligible_branches || []).join(", ")}</div>
            <div><strong>Qualifications:</strong> {detailJob.min_qualifications} (Min CGPA: {detailJob.min_cgpa})</div>
            <div><strong>Selection Rounds:</strong> {(detailJob.selection_rounds || []).join(" → ")}</div>
            <div><strong>Description:</strong> {detailJob.job_description}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
