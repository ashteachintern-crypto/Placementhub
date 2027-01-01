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
import { KpiCard, Modal, StatusBadge, useConfirm, useToast } from "@/components/ui";

export default function CollegeCompaniesPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [data, setData] = useState<any>({ kpis: {}, placementRequests: [], hiringOverview: [], schedules: [] });
  const [loading, setLoading] = useState(true);
  const [detailRequest, setDetailRequest] = useState<any>(null);
  const [rejectModalRequest, setRejectModalRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [publishRequestModal, setPublishRequestModal] = useState<any>(null);
  const [publishRequestAudience, setPublishRequestAudience] = useState("All Eligible Students");
  const [actionSubmitting, setActionSubmitting] = useState(false);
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

  const openRejectPopup = (reqItem: any) => {
    setDetailRequest(null);
    setRejectReason("");
    setRejectModalRequest(reqItem);
  };

  const handleRequestAction = async (id: number, action: "Accept" | "Reject", reasonOverride?: string) => {
    setActionSubmitting(true);
    try {
      await apiFetch(`/college/placement-requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({
          action,
          rejectionReason: action === "Reject" ? (reasonOverride ?? rejectReason).trim() || undefined : undefined,
        }),
      });
      toast(`Placement request ${action === "Accept" ? "accepted" : "rejected"}!`);
      setDetailRequest(null);
      setRejectModalRequest(null);
      setRejectReason("");
      await loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleAcceptWithConfirm = async (reqItem: any) => {
    const ok = await confirm({
      title: "Accept Placement Request?",
      message: `Are you sure you want to accept the placement request from ${reqItem.company_name} for "${reqItem.job_title}" (${reqItem.package_ctc})? You can publish it to students right after.`,
      confirmText: "Yes, Accept Request",
      cancelText: "Cancel",
      tone: "primary",
    });
    if (!ok) return;
    await handleRequestAction(reqItem.id, "Accept");
  };

  const handlePublishPlacementRequest = async (reqItem: any, published: boolean) => {
    if (!published) {
      const ok = await confirm({
        title: "Unpublish Placement Opportunity?",
        message: `Are you sure you want to unpublish "${reqItem.job_title}" by ${reqItem.company_name} from students?`,
        confirmText: "Yes, Unpublish",
        cancelText: "Cancel",
        tone: "warning",
      });
      if (!ok) return;
    }
    setActionSubmitting(true);
    try {
      await apiFetch(`/college/placement-requests/${reqItem.id}/publish`, {
        method: "POST",
        body: JSON.stringify({
          published,
          audience: publishRequestAudience,
        }),
      });
      toast(
        published
          ? `${reqItem.company_name} (${reqItem.job_title}) published to students!`
          : "Placement opportunity unpublished from students."
      );
      setPublishRequestModal(null);
      setDetailRequest(null);
      await loadData();
    } catch (err: any) {
      toast(err.message || "Failed to update publish status", "error");
    } finally {
      setActionSubmitting(false);
    }
  };

  const handlePublishSchedule = async (schedule: any, forceVal?: boolean) => {
    const nextVal = forceVal !== undefined ? forceVal : !schedule.published_to_students;
    if (!nextVal) {
      const ok = await confirm({
        title: "Unpublish Schedule?",
        message: `Are you sure you want to unpublish "${schedule.round_title}" (${schedule.company_name}) from students?`,
        confirmText: "Yes, Unpublish",
        cancelText: "Cancel",
        tone: "warning",
      });
      if (!ok) return;
    }
    try {
      await apiFetch(`/college/schedules/${schedule.id}/publish`, {
        method: "POST",
        body: JSON.stringify({
          published: nextVal,
          audience: publishAudience,
        }),
      });
      toast(
        nextVal === false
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
          <div className="ph-breadcrumb">College Panel / Company Management</div>
          <h1 className="ph-page-title mt-1">Company Management</h1>
          <p className="text-[14px] text-[#64748B] mt-1">
            Manage company placement requests, hiring progress, and publish tests &amp; interview schedules to students.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/college/messenger"
            className="ph-btn-secondary px-4 py-2 text-[13px]"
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
      <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 font-bold text-[#14233B]">
            <Briefcase className="w-4 h-4 text-[#0756D9]" />
            Company Placement Requests
            <span className="text-xs font-semibold text-[#0756D9] bg-[#DCEBFC]/60 px-2.5 py-0.5 rounded-full">
              {kpis.pendingRequests ?? 0} Pending
            </span>
          </div>
          <span className="text-xs text-[#64748B]">Also visible in Messenger with Accept / Reject actions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase">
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
                    <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                    <td className="py-3 px-3 font-semibold text-[#14233B]">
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
                      {req.status === "Accepted" && (
                        <div
                          className={`text-[11px] font-semibold mt-1 ${
                            req.published_to_students ? "text-emerald-700" : "text-[#64748B]"
                          }`}
                        >
                          {req.published_to_students ? "• Published to Students" : "• Not Published Yet"}
                        </div>
                      )}
                      {req.status === "Rejected" && req.rejection_reason && (
                        <div className="text-[11px] text-[#DC2626] mt-1 max-w-[180px] truncate" title={req.rejection_reason}>
                          {req.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                        {req.status === "Pending" ? (
                          <>
                            <button
                              type="button"
                              disabled={actionSubmitting}
                              onClick={() => handleAcceptWithConfirm(req)}
                              className="px-3 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              type="button"
                              disabled={actionSubmitting}
                              onClick={() => openRejectPopup(req)}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : req.status === "Accepted" ? (
                          req.published_to_students ? (
                            <button
                              type="button"
                              disabled={actionSubmitting}
                              onClick={() => handlePublishPlacementRequest(req, false)}
                              className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={actionSubmitting}
                              onClick={() => {
                                setPublishRequestAudience(req.published_audience || "All Eligible Students");
                                setPublishRequestModal(req);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Upload className="w-3.5 h-3.5" /> Publish
                            </button>
                          )
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setDetailRequest(req)}
                          className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-slate-700 font-semibold"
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
      <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="font-bold text-[#14233B]">Company-wise Hiring Overview</div>
          <span className="text-xs text-slate-400">Click any company to inspect student applications</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase">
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
                  <td className="py-3 px-3 font-semibold text-[#14233B]">
                    <Link href={`/college/companies/${row.company_id}`} className="flex items-center gap-2 hover:text-[#0756D9]">
                      <span className="w-7 h-7 rounded-lg bg-[#0756D9] text-white text-[11px] font-bold flex items-center justify-center">
                        {row.short_code || row.company_name.slice(0, 1)}
                      </span>
                      {row.company_name}
                    </Link>
                  </td>
                  <td className="py-3 px-3 font-medium">{row.applied}</td>
                  <td className="py-3 px-3 text-emerald-700 font-semibold">{row.shortlisted}</td>
                  <td className="py-3 px-3 text-rose-600 font-semibold">{row.rejected}</td>
                  <td className="py-3 px-3 text-[#0756D9] font-semibold">{row.selected}</td>
                  <td className="py-3 px-3 text-right">
                    <Link
                      href={`/college/companies/${row.company_id}`}
                      className="inline-flex items-center gap-1 text-[#0756D9] font-semibold hover:underline"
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
      <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 font-bold text-[#14233B]">
            <Calendar className="w-4 h-4 text-[#0756D9]" />
            Tests &amp; Interview Schedule
          </div>
          <span className="text-xs text-[#0756D9] bg-[#DCEBFC]/60 px-2.5 py-1 rounded-lg font-medium">
            Publish rounds to make schedules visible to connected students
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase">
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
                  <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                  <td className="py-3 px-3 font-semibold text-[#14233B]">{s.company_name}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{s.round_title}</td>
                  <td className="py-3 px-3 text-slate-600">
                    <div>{new Date(s.scheduled_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                    <div className="text-[11px] text-slate-400">{s.start_time}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      {s.mode === "Online" ? <Video className="w-3.5 h-3.5 text-[#0756D9]" /> : <MapPin className="w-3.5 h-3.5 text-slate-400" />}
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
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-[#D8E3F0] font-medium">
                        Not Published
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {s.published_to_students ? (
                      <button
                        onClick={() => handlePublishSchedule(s, false)}
                        className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                      >
                        Unpublish
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setPublishScheduleModal(s);
                          setPublishAudience(s.published_audience || "All Eligible Students");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white font-semibold inline-flex items-center gap-1"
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

      {/* Placement Request Details Modal (with Accept & Reject Popup Trigger) */}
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
              <div className="flex items-center gap-2">
                <StatusBadge status={detailRequest.status} />
              </div>
              <div className="flex items-center gap-2">
                {detailRequest.status === "Pending" && (
                  <>
                    <button
                      type="button"
                      disabled={actionSubmitting}
                      onClick={() => openRejectPopup(detailRequest)}
                      className="px-4 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold"
                    >
                      Reject Request
                    </button>
                    <button
                      type="button"
                      disabled={actionSubmitting}
                      onClick={() => handleAcceptWithConfirm(detailRequest)}
                      className="px-4 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold"
                    >
                      Accept Request
                    </button>
                  </>
                )}
                {detailRequest.status === "Accepted" && (
                  detailRequest.published_to_students ? (
                    <button
                      type="button"
                      disabled={actionSubmitting}
                      onClick={() => handlePublishPlacementRequest(detailRequest, false)}
                      className="px-4 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold"
                    >
                      Unpublish from Students
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionSubmitting}
                      onClick={() => {
                        setPublishRequestAudience(detailRequest.published_audience || "All Eligible Students");
                        setPublishRequestModal(detailRequest);
                        setDetailRequest(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" /> Publish to Students
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDetailRequest(null);
                    setRejectReason("");
                  }}
                  className="px-4 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold text-slate-600"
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
            {detailRequest.status === "Rejected" && detailRequest.rejection_reason && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                <strong>Rejection Reason:</strong> {detailRequest.rejection_reason}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-[#D8E3F0]">
              <div><strong>Package (CTC):</strong> {detailRequest.package_ctc}</div>
              <div><strong>Openings:</strong> {detailRequest.num_openings}</div>
              <div><strong>Job Type:</strong> {detailRequest.job_type}</div>
              <div><strong>Hiring Mode:</strong> {detailRequest.hiring_mode}</div>
              <div><strong>Min CGPA:</strong> {detailRequest.min_cgpa}</div>
              <div><strong>Branches:</strong> {(detailRequest.eligible_branches || []).join(", ")}</div>
            </div>
            <div>
              <strong>Job Description (JD):</strong>
              <p className="mt-1 p-3 rounded-xl bg-[#DCEBFC]/40 border border-blue-100 text-slate-700 whitespace-pre-line">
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

      {/* Reject Placement Request Popup */}
      <Modal
        open={Boolean(rejectModalRequest)}
        onClose={() => {
          if (actionSubmitting) return;
          setRejectModalRequest(null);
          setRejectReason("");
        }}
        title="Reject Placement Request"
        subtitle={
          rejectModalRequest
            ? `${rejectModalRequest.company_name} • ${rejectModalRequest.job_title}`
            : ""
        }
        maxWidth="max-w-lg"
        footer={
          rejectModalRequest && (
            <>
              <button
                type="button"
                disabled={actionSubmitting}
                onClick={() => {
                  setRejectModalRequest(null);
                  setRejectReason("");
                }}
                className="px-4 py-2 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionSubmitting}
                onClick={() => handleRequestAction(rejectModalRequest.id, "Reject", rejectReason)}
                className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <XCircle className="w-3.5 h-3.5" />
                {actionSubmitting ? "Rejecting..." : "Confirm Reject"}
              </button>
            </>
          )
        }
      >
        {rejectModalRequest && (
          <div className="space-y-4 text-xs text-slate-700">
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-[#14233B] truncate">{rejectModalRequest.company_name}</div>
                <div className="text-[11px] text-[#64748B] truncate">
                  {rejectModalRequest.job_title} • CTC: {rejectModalRequest.package_ctc}
                </div>
              </div>
              <StatusBadge status={rejectModalRequest.status} />
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-[#14233B]">Quick Reasons</div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Package below institute policy",
                  "Eligibility criteria mismatch",
                  "Placement quota already filled",
                  "Schedule conflicts with academic calendar",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectReason(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                      rejectReason === preset
                        ? "bg-rose-50 border-rose-300 text-[#DC2626]"
                        : "bg-white border-[#D8E3F0] text-[#64748B] hover:border-[#0756D9] hover:text-[#14233B]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#14233B] mb-1.5">
                Rejection Reason
              </label>
              <textarea
                rows={3}
                autoFocus
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Write a reason for rejecting this company placement request..."
                className="w-full px-3 py-2 rounded-xl border border-[#D8E3F0] bg-white text-xs text-[#14233B] focus:outline-none focus:border-[#0756D9]"
              />
              <p className="text-[11px] text-[#64748B] mt-1">
                This reason will be shared with the company in their notifications and Messenger thread.
              </p>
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
              className="px-4 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={() => handlePublishSchedule(publishScheduleModal, true)}
              className="px-4 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold"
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
            className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white"
          >
            <option>All Eligible Students</option>
            <option>Shortlisted Students Only</option>
            <option>CSE, IT &amp; ECE Departments</option>
          </select>
          <p className="text-[#64748B]">
            Connected students will receive an immediate notification and see this test/interview schedule in their dashboard.
          </p>
        </div>
      </Modal>

      {/* Publish Accepted Placement Request Confirmation Popup */}
      <Modal
        open={Boolean(publishRequestModal)}
        onClose={() => {
          if (actionSubmitting) return;
          setPublishRequestModal(null);
        }}
        title="Publish Placement Request to Students?"
        subtitle={
          publishRequestModal
            ? `${publishRequestModal.company_name} – ${publishRequestModal.job_title} (${publishRequestModal.package_ctc})`
            : ""
        }
        maxWidth="max-w-lg"
        footer={
          publishRequestModal && (
            <>
              <button
                type="button"
                disabled={actionSubmitting}
                onClick={() => setPublishRequestModal(null)}
                className="px-4 py-2 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#14233B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionSubmitting}
                onClick={() => handlePublishPlacementRequest(publishRequestModal, true)}
                className="px-4 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {actionSubmitting ? "Publishing..." : "Yes, Publish Now"}
              </button>
            </>
          )
        }
      >
        {publishRequestModal && (
          <div className="space-y-3.5 text-xs text-slate-700">
            <div className="p-3 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0]">
              <div className="font-bold text-[#14233B]">{publishRequestModal.company_name}</div>
              <div className="text-[#64748B] mt-0.5">
                Role: {publishRequestModal.job_title} • CTC: {publishRequestModal.package_ctc}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#14233B] mb-1.5">Target Student Audience</label>
              <select
                value={publishRequestAudience}
                onChange={(e) => setPublishRequestAudience(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
              >
                <option>All Eligible Students</option>
                <option>All Connected Students</option>
                <option>Final Year Batch Students</option>
              </select>
            </div>
            <p className="text-[#64748B]">
              Are you sure you want to publish this placement opportunity? Connected students will immediately see it under Available Opportunities and be able to apply.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
