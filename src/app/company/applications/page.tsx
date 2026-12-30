"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  CheckCircle2,
  Calendar,
  UserCheck,
  XCircle,
  Search,
  Building2,
  Briefcase,
  SlidersHorizontal,
  Eye,
  CalendarPlus,
  Download,
  MoreHorizontal,
  X,
  RotateCcw,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  Modal,
  PaginationBar,
  exportRowsToCsv,
  useToast,
} from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

function ApplicationStatusPill({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  if (s.includes("shortlist")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
        Shortlisted
      </span>
    );
  }
  if (s.includes("interview") || s.includes("schedul")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] whitespace-nowrap">
        <Calendar className="w-3.5 h-3.5 text-[#0284C7]" />
        Interview Scheduled
      </span>
    );
  }
  if (s.includes("hired") || s.includes("select")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EDE9FE] text-[#6D28D9] border border-[#DDD6FE] whitespace-nowrap">
        <UserCheck className="w-3.5 h-3.5 text-[#7C3AED]" />
        Hired
      </span>
    );
  }
  if (s.includes("reject")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
      {status || "Applied"}
    </span>
  );
}

export default function CompanyApplicationsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [applications, setApplications] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [viewApp, setViewApp] = useState<any>(null);

  // Schedule Interview modal state
  const [scheduleApp, setScheduleApp] = useState<any>(null);
  const [roundTitle, setRoundTitle] = useState("Technical Interview Round 1");
  const [scheduledDate, setScheduledDate] = useState("2026-12-28");
  const [startTime, setStartTime] = useState("10:30 AM");
  const [mode, setMode] = useState("Online");
  const [scheduling, setScheduling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/company/applications");
      setApplications(res.applications || []);
      setKpis(res.kpis || {});
    } catch (err: any) {
      toast(err.message || "Failed to load applications", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/company/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast(`Application marked as ${status}`);
      setOpenMenuId(null);
      setViewApp(null);
      load();
    } catch (err: any) {
      toast(err.message || "Update failed", "error");
    }
  };

  const handleBulkStatus = async (status: string) => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(
        selectedIds.map((id) =>
          apiFetch(`/company/applications/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
          })
        )
      );
      toast(`Updated ${selectedIds.length} application(s) to ${status}`);
      setSelectedIds([]);
      load();
    } catch (err: any) {
      toast(err.message || "Bulk update failed", "error");
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleApp) return;
    setScheduling(true);
    try {
      await apiFetch("/company/interviews", {
        method: "POST",
        body: JSON.stringify({
          collegeId: scheduleApp.college_id,
          studentId: scheduleApp.student_id,
          roundTitle,
          interviewType: "Technical",
          roleTitle: scheduleApp.role_applied,
          scheduledDate,
          startTime,
          mode,
        }),
      });
      toast(`Interview scheduled for ${scheduleApp.student_name}!`);
      setScheduleApp(null);
      load();
    } catch (err: any) {
      toast(err.message || "Failed to schedule interview", "error");
    } finally {
      setScheduling(false);
    }
  };

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      if (tab !== "All" && a.status !== tab) return false;
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (collegeFilter !== "All" && a.college_name !== collegeFilter) return false;
      if (roleFilter !== "All" && a.role_applied !== roleFilter) return false;
      if (branchFilter !== "All" && a.branch !== branchFilter) return false;
      if (
        search &&
        !`${a.student_name} ${a.roll_no} ${a.college_name} ${a.role_applied}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [applications, tab, statusFilter, collegeFilter, roleFilter, branchFilter, search]);

  const pageSize = 8;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const colleges = useMemo(
    () => Array.from(new Set(applications.map((a) => a.college_name).filter(Boolean))),
    [applications]
  );
  const roles = useMemo(
    () => Array.from(new Set(applications.map((a) => a.role_applied).filter(Boolean))),
    [applications]
  );
  const branches = useMemo(
    () => Array.from(new Set(applications.map((a) => a.branch).filter(Boolean))),
    [applications]
  );

  const allPageChecked = paginated.length > 0 && paginated.every((a) => selectedIds.includes(a.id));

  const handleDownloadOfferOrCv = (app: any) => {
    exportRowsToCsv(`${app.student_name.replace(/\s+/g, "_")}_${app.status}.csv`, [
      {
        StudentName: app.student_name,
        RollNo: app.roll_no,
        College: app.college_name,
        Branch: app.branch,
        RoleApplied: app.role_applied,
        CGPA: app.cgpa,
        Status: app.status,
        AppliedOn: app.applied_on,
      },
    ]);
    toast(`Downloaded summary for ${app.student_name}`);
  };

  return (
    <div className="space-y-6" onClick={() => openMenuId !== null && setOpenMenuId(null)}>
      {/* Header */}
      <div>
        <div className="text-xs font-medium text-slate-500">Company Panel / Applications</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Users className="w-6 h-6 text-[#1D63ED]" />
          <h1 className="text-2xl font-bold text-[#0F172A]">Applications</h1>
        </div>
        <p className="text-sm text-slate-500 mt-0.5">
          View and manage student applications from accepted colleges for your placement requests.
        </p>
      </div>

      {/* 5 Tinted KPI Cards matching mockup */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="rounded-xl border border-[#D6E4FF] bg-[#F4F8FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#1D63ED] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.total ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Total Applications</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#CBEFD8] bg-[#F2FBF5] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.shortlisted ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Shortlisted</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#CFE3FF] bg-[#F0F7FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#1D63ED] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.interviewScheduled ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Interview Scheduled</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5D7FE] bg-[#F7F3FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.hired ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Hired</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#FED7D7] bg-[#FFF5F5] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.rejected ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Rejected</div>
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-card p-5 space-y-4">
        {/* 5 Icon Status Tabs matching mockup */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            {
              key: "All",
              label: `All Applications (${kpis.total ?? 0})`,
              icon: <Users className="w-4 h-4" />,
              inactiveIconClass: "text-[#1D63ED]",
            },
            {
              key: "Shortlisted",
              label: `Shortlisted (${kpis.shortlisted ?? 0})`,
              icon: <CheckCircle2 className="w-4 h-4" />,
              inactiveIconClass: "text-[#16A34A]",
            },
            {
              key: "Interview Scheduled",
              label: `Interview Scheduled (${kpis.interviewScheduled ?? 0})`,
              icon: <Calendar className="w-4 h-4" />,
              inactiveIconClass: "text-[#1D63ED]",
            },
            {
              key: "Hired",
              label: `Hired (${kpis.hired ?? 0})`,
              icon: <UserCheck className="w-4 h-4" />,
              inactiveIconClass: "text-[#6D28D9]",
            },
            {
              key: "Rejected",
              label: `Rejected (${kpis.rejected ?? 0})`,
              icon: <X className="w-4 h-4" />,
              inactiveIconClass: "text-[#DC2626]",
            },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition inline-flex items-center justify-center gap-2 ${
                  active
                    ? "bg-[#1D63ED] text-white border-[#1D63ED] shadow-sm"
                    : "bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:bg-slate-100"
                }`}
              >
                <span className={active ? "text-white" : t.inactiveIconClass}>{t.icon}</span>
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex-1 relative min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student name, roll no. or college..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-44">
              <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={collegeFilter}
                onChange={(e) => {
                  setCollegeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white font-medium text-[#0F172A]"
              >
                <option value="All">All Colleges</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 sm:w-40">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white font-medium text-[#0F172A]"
              >
                <option value="All">All Roles</option>
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 sm:w-36">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white font-medium text-[#0F172A]"
              >
                <option value="All">All Status</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Interview Scheduled">Interview Scheduled</option>
                <option value="Hired">Hired</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                showMoreFilters
                  ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                  : "bg-[#F4F8FF] text-[#1D63ED] border-[#D6E4FF] hover:bg-[#E8F1FF]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> More Filters
            </button>
          </div>
        </div>

        {showMoreFilters && (
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600">Branch:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white"
                >
                  <option value="All">All Branches</option>
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  exportRowsToCsv(
                    "Company_Applications.csv",
                    filtered.map((a) => ({
                      Student: a.student_name,
                      RollNo: a.roll_no,
                      College: a.college_name,
                      Branch: a.branch,
                      Role: a.role_applied,
                      AppliedOn: a.applied_on,
                      Status: a.status,
                    }))
                  );
                  toast("Exported applications CSV");
                }}
                className="px-3 py-1.5 rounded-lg border border-[#D6E4FF] bg-white text-[#1D63ED] font-semibold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Export Filtered
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setTab("All");
                setSearch("");
                setCollegeFilter("All");
                setRoleFilter("All");
                setStatusFilter("All");
                setBranchFilter("All");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset All
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={allPageChecked}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? paginated.map((a) => a.id) : [])
                    }
                    className="rounded border-slate-300 text-[#1D63ED]"
                    aria-label="Select all rows on page"
                  />
                </th>
                <th className="py-2.5 px-2.5">#</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Roll No.</th>
                <th className="py-2.5 px-3">College</th>
                <th className="py-2.5 px-3">Branch</th>
                <th className="py-2.5 px-3">Role Applied</th>
                <th className="py-2.5 px-3">Applied On</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No applications match the selected filters.
                  </td>
                </tr>
              ) : (
                paginated.map((a, idx) => {
                  const isHired = String(a.status || "").toLowerCase().includes("hired");
                  const isRejected = String(a.status || "").toLowerCase().includes("reject");
                  const checked = selectedIds.includes(a.id);

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                            )
                          }
                          className="rounded border-slate-300 text-[#1D63ED]"
                          aria-label={`Select ${a.student_name}`}
                        />
                      </td>
                      <td className="py-3 px-2.5 text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-[#0F172A]">{a.student_name}</td>
                      <td className="py-3 px-3 text-slate-600">{a.roll_no}</td>
                      <td className="py-3 px-3 text-slate-700">{a.college_name}</td>
                      <td className="py-3 px-3 text-slate-700">{a.branch}</td>
                      <td className="py-3 px-3 text-slate-700">{a.role_applied}</td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {new Date(a.applied_on).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-3">
                        <ApplicationStatusPill status={a.status} />
                      </td>
                      <td className="py-3 px-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5 text-slate-600">
                          <button
                            type="button"
                            onClick={() => setViewApp(a)}
                            title="View CV & Details"
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-[#0F172A] hover:text-[#1D63ED]"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {!isRejected && !isHired && (
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleApp(a);
                                setRoundTitle("Technical Interview Round 1");
                              }}
                              title="Schedule Interview"
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-[#0F172A] hover:text-[#1D63ED]"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                          )}

                          {isHired && (
                            <button
                              type="button"
                              onClick={() => handleDownloadOfferOrCv(a)}
                              title="Download Offer Summary"
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-[#0F172A] hover:text-[#1D63ED]"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setOpenMenuId(openMenuId === a.id ? null : a.id)}
                            title="More Actions"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>

                        {openMenuId === a.id && (
                          <div className="absolute right-3 top-10 z-30 w-48 rounded-xl bg-white border border-[#E2E8F0] shadow-lg py-1.5 text-left text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setViewApp(a);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3.5 py-2 hover:bg-slate-50 font-medium text-[#0F172A] flex items-center gap-2"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#1D63ED]" /> View Profile &amp; CV
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(a.id, "Shortlisted")}
                              className="w-full px-3.5 py-2 hover:bg-emerald-50 font-medium text-emerald-700 flex items-center gap-2"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Mark Shortlisted
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleApp(a);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3.5 py-2 hover:bg-blue-50 font-medium text-[#1D63ED] flex items-center gap-2"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" /> Schedule Interview
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(a.id, "Hired")}
                              className="w-full px-3.5 py-2 hover:bg-purple-50 font-medium text-purple-700 flex items-center gap-2"
                            >
                              <UserCheck className="w-3.5 h-3.5" /> Mark Hired
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(a.id, "Rejected")}
                              className="w-full px-3.5 py-2 hover:bg-rose-50 font-medium text-rose-600 flex items-center gap-2"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Mark Rejected
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Selected Bulk Strip + Pagination */}
        {selectedIds.length > 0 && (
          <div className="p-3 rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-[#1D63ED]">
              {selectedIds.length} application(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkStatus("Shortlisted")}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                Shortlist Selected
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus("Hired")}
                className="px-3 py-1.5 rounded-lg bg-[#6D28D9] hover:bg-purple-700 text-white font-semibold"
              >
                Mark Hired
              </button>
              <button
                type="button"
                onClick={() => router.push("/company/interviews")}
                className="px-3 py-1.5 rounded-lg border border-[#D6E4FF] bg-white text-[#1D63ED] font-semibold"
              >
                Open Interview Management
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <PaginationBar
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          label="applications"
        />
      </div>

      {/* View Candidate Resume & Update Status Modal */}
      <Modal
        open={Boolean(viewApp)}
        onClose={() => setViewApp(null)}
        title={viewApp ? `${viewApp.student_name} – ${viewApp.role_applied}` : ""}
        subtitle={viewApp ? `${viewApp.college_name} • ${viewApp.branch} • CGPA ${viewApp.cgpa}` : ""}
        footer={
          viewApp && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => updateStatus(viewApp.id, "Shortlisted")}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Shortlist
              </button>
              <button
                onClick={() => {
                  const target = viewApp;
                  setViewApp(null);
                  setScheduleApp(target);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1751C8] text-white text-xs font-semibold"
              >
                Schedule Interview
              </button>
              <button
                onClick={() => updateStatus(viewApp.id, "Hired")}
                className="px-3.5 py-2 rounded-lg bg-[#6D28D9] hover:bg-purple-700 text-white text-xs font-semibold"
              >
                Hire Candidate
              </button>
              <button
                onClick={() => updateStatus(viewApp.id, "Rejected")}
                className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
              >
                Reject
              </button>
            </div>
          )
        }
      >
        {viewApp && <CvPreviewCard cvData={viewApp.cv_data} />}
      </Modal>

      {/* Quick Schedule Interview Modal */}
      <Modal
        open={Boolean(scheduleApp)}
        onClose={() => setScheduleApp(null)}
        title={scheduleApp ? `Schedule Interview – ${scheduleApp.student_name}` : ""}
        subtitle={scheduleApp ? `${scheduleApp.college_name} • ${scheduleApp.role_applied}` : ""}
      >
        {scheduleApp && (
          <form onSubmit={handleScheduleInterview} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Interview Round *</label>
              <input
                required
                value={roundTitle}
                onChange={(e) => setRoundTitle(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="ph-input bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Time *</label>
                <input
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="ph-input bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mode</label>
                <select value={mode} onChange={(e) => setMode(e.target.value)} className="ph-input bg-white">
                  <option>Online</option>
                  <option>Offline</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleApp(null)}
                className="ph-btn-secondary px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={scheduling} className="ph-btn-primary px-4 py-2 text-xs">
                {scheduling ? "Scheduling..." : "Confirm Schedule"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
