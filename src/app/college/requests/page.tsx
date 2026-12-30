"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Inbox,
  UserPlus,
  Briefcase,
  CheckCircle2,
  Clock,
  Search,
  Check,
  X,
  Eye,
  FileText,
  MessageSquare,
  Building2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CollegeRequestsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<{
    studentRequests: any[];
    companyRequests: any[];
    counts: any;
  }>({
    studentRequests: [],
    companyRequests: [],
    counts: {},
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "students" | "companies">("all");
  const [statusFilter, setStatusFilter] = useState<"Pending" | "All">("Pending");
  const [search, setSearch] = useState("");

  const [viewStudentReq, setViewStudentReq] = useState<any>(null);
  const [viewCompanyReq, setViewCompanyReq] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        studentRequests: any[];
        companyRequests: any[];
        counts: any;
      }>("/college/requests");
      setData(res);
    } catch (err: any) {
      toast(err.message || "Failed to load incoming requests", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const respondStudent = async (id: number, action: "Accept" | "Reject") => {
    try {
      await apiFetch(`/college/student-requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ action, rejectionReason: rejectReason || undefined }),
      });
      toast(`Student join request ${action === "Accept" ? "accepted" : "rejected"}!`);
      setViewStudentReq(null);
      setRejectReason("");
      loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const respondCompany = async (id: number, action: "Accept" | "Reject") => {
    try {
      await apiFetch(`/college/placement-requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ action, rejectionReason: rejectReason || undefined }),
      });
      toast(`Company placement request ${action === "Accept" ? "accepted" : "rejected"}!`);
      setViewCompanyReq(null);
      setRejectReason("");
      loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const filteredStudentReqs = useMemo(() => {
    return (data.studentRequests || []).filter((r) => {
      if (statusFilter === "Pending" && r.status !== "Pending") return false;
      if (
        search &&
        !`${r.student_name} ${r.enrollment_no} ${r.department_code} ${r.entered_college_query}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [data.studentRequests, statusFilter, search]);

  const filteredCompanyReqs = useMemo(() => {
    return (data.companyRequests || []).filter((r) => {
      if (statusFilter === "Pending" && r.status !== "Pending") return false;
      if (
        search &&
        !`${r.company_name} ${r.job_title} ${r.package_ctc} ${r.job_description || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [data.companyRequests, statusFilter, search]);

  const counts = data.counts || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">College Panel / Requests</div>
          <div className="flex items-center gap-2.5 mt-1">
            <Inbox className="w-6 h-6 text-[#1D63ED]" />
            <h1 className="ph-page-title">Incoming Requests (Students &amp; Companies)</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Review, accept, or reject join requests from students and placement requests from companies in one place.
          </p>
        </div>

        <Link href="/college/messenger" className="ph-btn-secondary px-4 py-2 text-xs self-start sm:self-auto">
          <MessageSquare className="w-4 h-4 text-[#1D63ED]" /> Open Messenger
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard icon={<Clock className="w-5 h-5" />} value={counts.totalPending ?? 0} label="Total Pending Requests" tone="amber" />
        <KpiCard icon={<UserPlus className="w-5 h-5" />} value={counts.pendingStudents ?? 0} label="Student Requests Pending" tone="blue" />
        <KpiCard icon={<Briefcase className="w-5 h-5" />} value={counts.pendingCompanies ?? 0} label="Company Requests Pending" tone="purple" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.totalAccepted ?? 0} label="Accepted Total" tone="green" />
      </div>

      {/* Filter Toolbar */}
      <div className="ph-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: `All Requests (${filteredStudentReqs.length + filteredCompanyReqs.length})` },
              { key: "students", label: `Student Join Requests (${filteredStudentReqs.length})` },
              { key: "companies", label: `Company Placement Requests (${filteredCompanyReqs.length})` },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  tab === t.key
                    ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                    : "bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="inline-flex bg-[#F1F5F9] border border-[#E2E8F0] p-0.5 rounded-xl text-xs">
            {(["Pending", "All"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  statusFilter === st ? "bg-white text-[#1D63ED] shadow-sm" : "text-slate-600"
                }`}
              >
                {st === "Pending" ? "Pending Only" : "All History"}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students, roll numbers, companies, or job roles..."
            className="ph-input pl-9"
          />
        </div>
      </div>

      {/* Section A: Student Join Requests */}
      {(tab === "all" || tab === "students") && (
        <div className="ph-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-[#0F172A]">
              <UserPlus className="w-4 h-4 text-[#1D63ED]" />
              Student Join Requests ({filteredStudentReqs.length})
            </div>
            <Link href="/college/students" className="text-xs text-[#1D63ED] font-semibold hover:underline">
              Open Student Management →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Department / Semester</th>
                  <th className="py-2.5 px-3">Code / Name Used</th>
                  <th className="py-2.5 px-3">CV</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">Loading student requests...</td>
                  </tr>
                ) : filteredStudentReqs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No {statusFilter === "Pending" ? "pending " : ""}student join requests.
                    </td>
                  </tr>
                ) : (
                  filteredStudentReqs.map((jr) => (
                    <tr key={jr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#0F172A]">{jr.student_name}</div>
                        <div className="text-[11px] text-slate-400">{jr.enrollment_no}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div>{jr.department_code} • {jr.course_name}</div>
                        <div className="text-[11px] text-slate-400">{jr.semester} • Batch {jr.admission_year}</div>
                      </td>
                      <td className="py-3 px-3 font-medium text-[#1D63ED]">{jr.entered_college_query}</td>
                      <td className="py-3 px-3">
                        {jr.cv_attached ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <FileText className="w-3.5 h-3.5" /> {jr.cv_file_name || "Attached"}
                          </span>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="py-3 px-3"><StatusBadge status={jr.status} /></td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {jr.status === "Pending" && (
                            <>
                              <button
                                onClick={() => respondStudent(jr.id, "Accept")}
                                className="ph-btn-primary px-2.5 py-1.5 text-xs"
                              >
                                <Check className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                onClick={() => setViewStudentReq(jr)}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setViewStudentReq(jr)}
                            className="ph-btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" /> Details &amp; CV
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
      )}

      {/* Section B: Company Placement Requests */}
      {(tab === "all" || tab === "companies") && (
        <div className="ph-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-[#0F172A]">
              <Building2 className="w-4 h-4 text-[#1D63ED]" />
              Company Placement Requests ({filteredCompanyReqs.length})
            </div>
            <Link href="/college/companies" className="text-xs text-[#1D63ED] font-semibold hover:underline">
              Open Company Management →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3">Role &amp; JD</th>
                  <th className="py-2.5 px-3">Package (CTC)</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">Loading company requests...</td>
                  </tr>
                ) : filteredCompanyReqs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No {statusFilter === "Pending" ? "pending " : ""}company placement requests.
                    </td>
                  </tr>
                ) : (
                  filteredCompanyReqs.map((pr) => (
                    <tr key={pr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#0C2346] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {pr.short_code || pr.company_name.slice(0, 1)}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0F172A]">{pr.company_name}</div>
                            <div className="text-[11px] text-slate-400">{pr.city || pr.industry}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-semibold text-[#0F172A]">{pr.job_title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{pr.job_description || "—"}</div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700">{pr.package_ctc}</td>
                      <td className="py-3 px-3 text-slate-500">
                        {new Date(pr.request_date).toLocaleDateString("en-GB")}
                      </td>
                      <td className="py-3 px-3"><StatusBadge status={pr.status} /></td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {pr.status === "Pending" && (
                            <>
                              <button
                                onClick={() => respondCompany(pr.id, "Accept")}
                                className="ph-btn-primary px-2.5 py-1.5 text-xs"
                              >
                                <Check className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                onClick={() => respondCompany(pr.id, "Reject")}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setViewCompanyReq(pr)}
                            className="ph-btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" /> View JD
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
      )}

      {/* Student Join Request Modal */}
      <Modal
        open={Boolean(viewStudentReq)}
        onClose={() => setViewStudentReq(null)}
        title={viewStudentReq ? `${viewStudentReq.student_name} – Join Request` : ""}
        subtitle={viewStudentReq ? `Joined using: ${viewStudentReq.entered_college_query}` : ""}
        footer={
          viewStudentReq && (
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              {viewStudentReq.status === "Pending" && (
                <input
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Optional rejection reason / correction note..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              )}
              <div className="flex items-center gap-2 ml-auto">
                {viewStudentReq.status === "Pending" && (
                  <>
                    <button
                      onClick={() => respondStudent(viewStudentReq.id, "Reject")}
                      className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => respondStudent(viewStudentReq.id, "Accept")}
                      className="ph-btn-primary px-4 py-2 text-xs"
                    >
                      Accept Student
                    </button>
                  </>
                )}
                <button
                  onClick={() => setViewStudentReq(null)}
                  className="ph-btn-secondary px-3.5 py-2 text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {viewStudentReq && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0] text-xs">
              <div><strong>Enrollment No:</strong> {viewStudentReq.enrollment_no}</div>
              <div><strong>Department:</strong> {viewStudentReq.department_code}</div>
              <div><strong>Course:</strong> {viewStudentReq.course_name}</div>
              <div><strong>Admission Year / Sem:</strong> {viewStudentReq.admission_year} • {viewStudentReq.semester}</div>
              <div className="col-span-2"><strong>CV Attachment:</strong> {viewStudentReq.cv_file_name || "Institutional CV Profile"}</div>
            </div>
            {viewStudentReq.cv_snapshot && Object.keys(viewStudentReq.cv_snapshot).length > 0 && (
              <CvPreviewCard cvData={viewStudentReq.cv_snapshot} />
            )}
          </div>
        )}
      </Modal>

      {/* Company Placement Request Modal */}
      <Modal
        open={Boolean(viewCompanyReq)}
        onClose={() => setViewCompanyReq(null)}
        title={viewCompanyReq ? `${viewCompanyReq.company_name} – Placement Request` : ""}
        subtitle={viewCompanyReq ? `Role(s): ${viewCompanyReq.job_title}` : ""}
        footer={
          viewCompanyReq && (
            <div className="w-full flex items-center justify-between gap-3">
              <StatusBadge status={viewCompanyReq.status} />
              <div className="flex items-center gap-2">
                {viewCompanyReq.status === "Pending" && (
                  <>
                    <button
                      onClick={() => respondCompany(viewCompanyReq.id, "Reject")}
                      className="px-4 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold"
                    >
                      Reject Request
                    </button>
                    <button
                      onClick={() => respondCompany(viewCompanyReq.id, "Accept")}
                      className="ph-btn-primary px-4 py-2 text-xs"
                    >
                      Accept Request
                    </button>
                  </>
                )}
                <button onClick={() => setViewCompanyReq(null)} className="ph-btn-secondary px-4 py-2 text-xs">
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {viewCompanyReq && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
              <div><strong>Package (CTC):</strong> {viewCompanyReq.package_ctc}</div>
              <div><strong>Openings:</strong> {viewCompanyReq.num_openings}</div>
              <div><strong>Job Type:</strong> {viewCompanyReq.job_type}</div>
              <div><strong>Hiring Mode:</strong> {viewCompanyReq.hiring_mode}</div>
              <div><strong>Min CGPA:</strong> {viewCompanyReq.min_cgpa}</div>
              <div><strong>Branches:</strong> {(viewCompanyReq.eligible_branches || []).join(", ")}</div>
            </div>
            <div>
              <strong>Job Description (JD):</strong>
              <p className="mt-1 p-3 rounded-xl bg-[#EDF4FF]/60 border border-[#D6E4FF] text-slate-700 whitespace-pre-line">
                {viewCompanyReq.job_description}
              </p>
            </div>
            <div><strong>Selection Rounds:</strong> {(viewCompanyReq.selection_rounds || []).join(" → ")}</div>
            <div><strong>Representative:</strong> {viewCompanyReq.rep_name} ({viewCompanyReq.rep_designation})</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
