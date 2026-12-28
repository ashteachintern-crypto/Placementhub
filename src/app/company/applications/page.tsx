"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  CheckCircle2,
  Calendar,
  Award,
  XCircle,
  Search,
  Eye,
  Check,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, PaginationBar, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CompanyApplicationsPage() {
  const { toast } = useToast();
  const [applications, setApplications] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [viewApp, setViewApp] = useState<any>(null);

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
      setViewApp(null);
      load();
    } catch (err: any) {
      toast(err.message || "Update failed", "error");
    }
  };

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      if (tab !== "All" && a.status !== tab) return false;
      if (collegeFilter !== "All" && a.college_name !== collegeFilter) return false;
      if (roleFilter !== "All" && a.role_applied !== roleFilter) return false;
      if (
        search &&
        !`${a.student_name} ${a.roll_no} ${a.college_name}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [applications, tab, collegeFilter, roleFilter, search]);

  const pageSize = 8;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const colleges = Array.from(new Set(applications.map((a) => a.college_name)));
  const roles = Array.from(new Set(applications.map((a) => a.role_applied)));

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-slate-500">Company Panel / Applications</div>
        <div className="flex items-center gap-2.5 mt-1">
          <ClipboardList className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
        </div>
        <p className="text-sm text-slate-500">
          View and manage student applications from accepted colleges for your placement requests.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <KpiCard icon={<ClipboardList className="w-5 h-5" />} value={kpis.total ?? 0} label="Total Applications" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="green" />
        <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.interviewScheduled ?? 0} label="Interview Scheduled" tone="indigo" />
        <KpiCard icon={<Award className="w-5 h-5" />} value={kpis.hired ?? 0} label="Hired" tone="purple" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={kpis.rejected ?? 0} label="Rejected" tone="rose" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "All", label: `All Applications (${kpis.total ?? 0})` },
            { key: "Shortlisted", label: `Shortlisted (${kpis.shortlisted ?? 0})` },
            { key: "Interview Scheduled", label: `Interview Scheduled (${kpis.interviewScheduled ?? 0})` },
            { key: "Hired", label: `Hired (${kpis.hired ?? 0})` },
            { key: "Rejected", label: `Rejected (${kpis.rejected ?? 0})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                tab === t.key ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, roll no. or college..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Colleges</option>
            {colleges.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <th className="py-2.5 px-3">#</th>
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
              {paginated.map((a, idx) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{a.student_name}</td>
                  <td className="py-3 px-3">{a.roll_no}</td>
                  <td className="py-3 px-3">{a.college_name}</td>
                  <td className="py-3 px-3">{a.branch}</td>
                  <td className="py-3 px-3">{a.role_applied}</td>
                  <td className="py-3 px-3">
                    {new Date(a.applied_on).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="py-3 px-3"><StatusBadge status={a.status} /></td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setViewApp(a)}
                        title="View CV & Details"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateStatus(a.id, "Shortlisted")}
                        title="Shortlist"
                        className="p-1.5 rounded-lg border border-emerald-200 hover:bg-emerald-50 text-emerald-600"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateStatus(a.id, "Rejected")}
                        title="Reject"
                        className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} label="applications" />
      </div>

      <Modal
        open={Boolean(viewApp)}
        onClose={() => setViewApp(null)}
        title={viewApp ? `${viewApp.student_name} – ${viewApp.role_applied}` : ""}
        subtitle={viewApp ? `${viewApp.college_name} • ${viewApp.branch} • CGPA ${viewApp.cgpa}` : ""}
        footer={
          viewApp && (
            <div className="flex flex-wrap gap-2">
              <button onClick={() => updateStatus(viewApp.id, "Shortlisted")} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                Shortlist
              </button>
              <button onClick={() => updateStatus(viewApp.id, "Interview Scheduled")} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                Mark Interview Scheduled
              </button>
              <button onClick={() => updateStatus(viewApp.id, "Hired")} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
                Hire Candidate
              </button>
              <button onClick={() => updateStatus(viewApp.id, "Rejected")} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold">
                Reject
              </button>
            </div>
          )
        }
      >
        {viewApp && <CvPreviewCard cvData={viewApp.cv_data} />}
      </Modal>
    </div>
  );
}
