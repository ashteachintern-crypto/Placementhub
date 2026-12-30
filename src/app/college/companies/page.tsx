"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Hourglass,
  CheckCircle2,
  XCircle,
  Briefcase,
  Calendar,
  MapPin,
  Video,
  ChevronRight,
  Upload,
  Check,
  X,
  MessageSquare,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, StatusBadge, useToast } from "@/components/ui";

export default function CollegeCompaniesPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>({ kpis: {}, placementRequests: [], hiringOverview: [], schedules: [] });
  const [loading, setLoading] = useState(true);
  const [detailRequest, setDetailRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [publishScheduleModal, setPublishScheduleModal] = useState<any>(null);
  const [publishAudience, setPublishAudience] = useState("All Eligible Students");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/college/companies");
      setData(res);
    } catch (err: any) {
      toast(err.message || "Failed to load company management", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRequestAction = async (id: number, action: "Accept" | "Reject") => {
    try {
      await apiFetch(`/college/placement-requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ action, rejectionReason: rejectReason || undefined }),
      });
      toast(`Placement request ${action === "Accept" ? "accepted" : "rejected"}!`);
      setDetailRequest(null);
      setRejectReason("");
      loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const handlePublishSchedule = async (schedule: any, forceVal?: boolean) => {
    try {
      await apiFetch(`/college/schedules/${schedule.id}/publish`, {
        method: "POST",
        body: JSON.stringify({
          published: forceVal !== undefined ? forceVal : !schedule.published_to_students,
          audience: publishAudience,
        }),
      });
      toast(
        forceVal === false
          ? "Schedule unpublished from students"
          : "Test & Interview schedule published to students!"
      );
      setPublishScheduleModal(null);
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to publish schedule", "error");
    }
  };

  const kpis = data.kpis || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">College Panel / Company Management</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Company Management</h1>
          <p className="text-sm text-slate-500">
            Manage company placement requests, hiring progress, and publish tests &amp; interview schedules to students.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/college/messenger"
            className="px-4 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" /> View Requests in Messenger
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard icon={<Building2 className="w-5 h-5" />} value={kpis.totalCompanies ?? 0} label="Total Companies" tone="blue" />
        <KpiCard icon={<Hourglass className="w-5 h-5" />} value={kpis.pendingRequests ?? 0} label="Pending Requests" tone="amber" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.acceptedCompanies ?? 0} label="Accepted Companies" tone="green" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={kpis.rejectedRequests ?? 0} label="Rejected Requests" tone="rose" />
      </div>

      {/* Section 1: Company Placement Requests */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Briefcase className="w-4 h-4 text-blue-600" />
            Company Placement Requests
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
              {kpis.pendingRequests ?? 0} Pending
            </span>
          </div>
          <span className="text-xs text-slate-500">Also visible in Messenger with Accept / Reject actions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Company</th>
                <th className="py-2.5 px-3">Role(s)</th>
                <th className="py-2.5 px-3">Package (CTC)</th>
                <th className="py-2.5 px-3">Request Date</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">Loading requests...</td>
                </tr>
              ) : (
                (data.placementRequests || []).map((req: any, idx: number) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                          {req.short_code || req.company_name.slice(0, 1)}
                        </span>
                        {req.company_name}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{req.job_title}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{req.package_ctc}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {new Date(req.request_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {req.status === "Pending" ? (
                          <>
                            <button
                              onClick={() => handleRequestAction(req.id, "Accept")}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              onClick={() => handleRequestAction(req.id, "Reject")}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 font-semibold inline-flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : null}
                        <button
                          onClick={() => setDetailRequest(req)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                        >
                          View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Company-wise Hiring Overview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="font-bold text-slate-900">Company-wise Hiring Overview</div>
          <span className="text-xs text-slate-400">Click any company to inspect student applications</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-2.5 px-3">Company</th>
                <th className="py-2.5 px-3">Applied</th>
                <th className="py-2.5 px-3">Shortlisted</th>
                <th className="py-2.5 px-3">Rejected</th>
                <th className="py-2.5 px-3">Selected</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(data.hiringOverview || []).map((row: any) => (
                <tr key={row.company_id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    <Link href={`/college/companies/${row.company_id}`} className="flex items-center gap-2 hover:text-blue-600">
                      <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                        {row.short_code || row.company_name.slice(0, 1)}
                      </span>
                      {row.company_name}
                    </Link>
                  </td>
                  <td className="py-3 px-3 font-medium">{row.applied}</td>
                  <td className="py-3 px-3 text-emerald-700 font-semibold">{row.shortlisted}</td>
                  <td className="py-3 px-3 text-rose-600 font-semibold">{row.rejected}</td>
                  <td className="py-3 px-3 text-blue-700 font-semibold">{row.selected}</td>
                  <td className="py-3 px-3 text-right">
                    <Link
                      href={`/college/companies/${row.company_id}`}
                      className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
                    >
                      Pipeline <ChevronRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Tests & Interview Schedule WITH "Publish to Students" Option (college.pdf Page 2 annotation!) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Calendar className="w-4 h-4 text-blue-600" />
            Tests &amp; Interview Schedule
          </div>
          <span className="text-xs text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg font-medium">
            Publish rounds to make schedules visible to connected students
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Company</th>
                <th className="py-2.5 px-3">Round / Test</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Location / Venue</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Student Visibility</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(data.schedules || []).map((s: any, idx: number) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{s.company_name}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{s.round_title}</td>
                  <td className="py-3 px-3 text-slate-600">
                    <div>{new Date(s.scheduled_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                    <div className="text-[11px] text-slate-400">{s.start_time}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      {s.mode === "Online" ? <Video className="w-3.5 h-3.5 text-blue-600" /> : <MapPin className="w-3.5 h-3.5 text-slate-400" />}
                      {s.location_or_venue}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={s.mode} />
                  </td>
                  <td className="py-3 px-3">
                    {s.published_to_students ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                        <CheckCircle2 className="w-3 h-3" /> Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                        Not Published
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {s.published_to_students ? (
                      <button
                        onClick={() => handlePublishSchedule(s, false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                      >
                        Unpublish
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setPublishScheduleModal(s);
                          setPublishAudience(s.published_audience || "All Eligible Students");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" /> Publish to Students
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Placement Request Details Modal (with Accept & Reject at bottom!) */}
      <Modal
        open={Boolean(detailRequest)}
        onClose={() => {
          setDetailRequest(null);
          setRejectReason("");
        }}
        title={detailRequest ? `${detailRequest.company_name} – Placement Request` : ""}
        subtitle={detailRequest ? `Role(s): ${detailRequest.job_title}` : ""}
        footer={
          detailRequest && (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <StatusBadge status={detailRequest.status} />
                {detailRequest.status === "Pending" && (
                  <input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Optional rejection reason..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                )}
              </div>
              <div className="flex items-center gap-2">
                {detailRequest.status === "Pending" && (
                  <>
                    <button
                      onClick={() => handleRequestAction(detailRequest.id, "Reject")}
                      className="px-4 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold"
                    >
                      Reject Request
                    </button>
                    <button
                      onClick={() => handleRequestAction(detailRequest.id, "Accept")}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Accept Request
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setDetailRequest(null);
                    setRejectReason("");
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {detailRequest && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div><strong>Package (CTC):</strong> {detailRequest.package_ctc}</div>
              <div><strong>Openings:</strong> {detailRequest.num_openings}</div>
              <div><strong>Job Type:</strong> {detailRequest.job_type}</div>
              <div><strong>Hiring Mode:</strong> {detailRequest.hiring_mode}</div>
              <div><strong>Min CGPA:</strong> {detailRequest.min_cgpa}</div>
              <div><strong>Branches:</strong> {(detailRequest.eligible_branches || []).join(", ")}</div>
            </div>
            <div>
              <strong>Job Description (JD):</strong>
              <p className="mt-1 p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-slate-700 whitespace-pre-line">
                {detailRequest.job_description || "—"}
              </p>
            </div>
            <div>
              <strong>Selection Rounds:</strong> {(detailRequest.selection_rounds || []).join(" → ")}
            </div>
            <div>
              <strong>Representative:</strong> {detailRequest.rep_name} ({detailRequest.rep_designation})
            </div>
          </div>
        )}
      </Modal>

      {/* Publish Schedule Modal */}
      <Modal
        open={Boolean(publishScheduleModal)}
        onClose={() => setPublishScheduleModal(null)}
        title="Publish Schedule to Students"
        subtitle={
          publishScheduleModal
            ? `${publishScheduleModal.company_name} – ${publishScheduleModal.round_title}`
            : ""
        }
        footer={
          <>
            <button
              onClick={() => setPublishScheduleModal(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={() => handlePublishSchedule(publishScheduleModal, true)}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Publish Now
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <label className="block font-semibold text-slate-700">Target Audience</label>
          <select
            value={publishAudience}
            onChange={(e) => setPublishAudience(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
          >
            <option>All Eligible Students</option>
            <option>Shortlisted Students Only</option>
            <option>CSE, IT &amp; ECE Departments</option>
          </select>
          <p className="text-slate-500">
            Connected students will receive an immediate notification and see this test/interview schedule in their dashboard.
          </p>
        </div>
      </Modal>
    </div>
  );
}
