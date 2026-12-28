"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Search, Check, Minus, X, Eye } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Modal, PaginationBar, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CollegeCompanyPipelinePage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const [company, setCompany] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    apiFetch(`/college/companies/${id}/pipeline`)
      .then((res) => {
        setCompany(res.company);
        setStudents(res.students || []);
      })
      .catch((err) => toast(err.message || "Failed to load pipeline", "error"));
  }, [id, toast]);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (statusFilter !== "All" && s.status !== statusFilter) return false;
      if (search && !`${s.student_name} ${s.enrollment_no}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [students, search, statusFilter]);

  const pageSize = 10;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const CheckCell = ({ active, tone }: { active: boolean; tone: "green" | "blue" | "red" }) => {
    if (!active) return <Minus className="w-4 h-4 text-slate-300 mx-auto" />;
    const cls =
      tone === "green"
        ? "bg-emerald-50 text-emerald-600"
        : tone === "blue"
        ? "bg-blue-50 text-blue-600"
        : "bg-rose-50 text-rose-600";
    return (
      <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center ${cls}`}>
        {tone === "red" ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div className="text-xs font-medium text-slate-500">
        Company Management &gt; {company?.company_name || "Company"}
      </div>

      {/* Company Header Card (NO 4-tab bar per college.pdf Page 6 annotation!) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white font-bold text-lg flex items-center justify-center shrink-0">
            {(company?.short_code || company?.company_name || "C").slice(0, 1)}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{company?.company_name || "Company"}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span>{company?.industry || "IT Services"}</span>
              <span>• {company?.city || "India"}</span>
              <span>• BE/B.Tech</span>
              <span>• 2026 Batch</span>
            </div>
          </div>
        </div>

        <Link
          href="/college/companies"
          className="px-4 py-2 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Company Management
        </Link>
      </div>

      {/* Search & Status Filter + Student Pipeline Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student name..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Status</option>
            <option value="Applied">Applied</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Interview Scheduled">Interview Scheduled</option>
            <option value="Hired">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3 text-center">Applied</th>
                <th className="py-2.5 px-3 text-center">Shortlisted</th>
                <th className="py-2.5 px-3 text-center">Interview</th>
                <th className="py-2.5 px-3 text-center">Rejected</th>
                <th className="py-2.5 px-3 text-center">Selected</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No student applications found for this company.
                  </td>
                </tr>
              ) : (
                paginated.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px] flex items-center justify-center">
                          {s.student_name
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                        <div>
                          <div className="font-semibold text-slate-900">{s.student_name}</div>
                          <div className="text-[11px] text-slate-400">{s.department_code} • CGPA {s.cgpa}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center"><CheckCell active={true} tone="green" /></td>
                    <td className="py-3 px-3 text-center"><CheckCell active={s.status === "Shortlisted" || s.status === "Hired"} tone="green" /></td>
                    <td className="py-3 px-3 text-center"><CheckCell active={s.status === "Interview Scheduled"} tone="blue" /></td>
                    <td className="py-3 px-3 text-center"><CheckCell active={s.status === "Rejected"} tone="red" /></td>
                    <td className="py-3 px-3 text-center"><CheckCell active={s.status === "Hired"} tone="green" /></td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedStudent(s)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} label="students" />
      </div>

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.student_name || "Student Application"}
        subtitle={selectedStudent ? `${selectedStudent.role_applied} • ${selectedStudent.department_code}` : ""}
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl text-xs">
              <span><strong>Roll No:</strong> {selectedStudent.enrollment_no}</span>
              <span><strong>CGPA:</strong> {selectedStudent.cgpa}</span>
              <StatusBadge status={selectedStudent.status} />
            </div>
            <CvPreviewCard
              cvData={{
                personal: { fullName: selectedStudent.student_name, email: selectedStudent.email },
                education: [{ qualification: "B.Tech", institute: "Partner College", year: "2026", score: `${selectedStudent.cgpa} CGPA` }],
                skills: [],
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
