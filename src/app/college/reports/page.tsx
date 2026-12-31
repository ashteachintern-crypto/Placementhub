"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Users,
  CheckCircle2,
  Percent,
  Building2,
  Award,
  Download,
  Printer,
  Filter,
  Calendar,
  Layers,
  Crown,
  ChevronDown,
  Search,
  Eye,
  Info,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KpiCard,
  Modal,
  StatusBadge,
  SvgDonutChart,
  SvgLineChart,
  exportRowsToCsv,
  useToast,
} from "@/components/ui";

export default function CollegeReportsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [academicYear, setAcademicYear] = useState("2025 – 2026");
  const [department, setDepartment] = useState("All Departments");
  const [dateRange, setDateRange] = useState("01 Apr 2025 – 31 Mar 2026");
  // Only Department Report, Student Report, Company Report (Placement Drive filter, Drive Report, Placement Summary removed!)
  const [activeTab, setActiveTab] = useState<"department" | "student" | "company">("department");
  const [tableSearch, setTableSearch] = useState("");
  const [detailRow, setDetailRow] = useState<any>(null);

  const loadReports = useCallback(async () => {
    try {
      const res = await apiFetch(
        `/college/reports?department=${encodeURIComponent(department)}&academicYear=${encodeURIComponent(academicYear)}`
      );
      setData(res);
    } catch (err: any) {
      toast(err.message || "Failed to load reports", "error");
    }
  }, [department, academicYear, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!data) {
    return <div className="p-8 text-sm text-slate-400">Loading placement analytics...</div>;
  }

  const kpis = data.kpis || {};
  const placedCount = kpis.studentsPlaced || 0;
  const unplacedCount = Math.max((kpis.totalStudents || 0) - placedCount, 0);
  const chartDepts: any[] = (data.departmentReport || []).slice(0, 5);
  const maxDeptTotal = Math.max(...chartDepts.map((d) => d.totalStudents || 0), 10);

  const exportCurrentReport = () => {
    if (activeTab === "department") {
      exportRowsToCsv("Department_Placement_Report.csv", data.departmentReport || []);
    } else if (activeTab === "student") {
      exportRowsToCsv(
        "Student_Placement_Report.csv",
        (data.studentReport || []).map((s: any) => ({
          Name: s.full_name,
          RollNo: s.enrollment_no,
          Department: s.department_code,
          CGPA: s.cgpa,
          Status: s.latest_status,
          Company: s.placed_company || "-",
          Package: s.offer_package || "-",
        }))
      );
    } else {
      exportRowsToCsv("Company_Placement_Report.csv", data.companyReport || []);
    }
    toast("Report exported to CSV!");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">College Panel / Reports</div>
          <div className="flex items-center gap-2.5 mt-1">
            <BarChart3 className="w-6 h-6 text-[#0756D9]" />
            <h1 className="ph-page-title">Reports</h1>
          </div>
          <p className="text-[14px] text-[#64748B] mt-1">
            Placement analytics, performance and detailed reports.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-[10px] border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            onClick={exportCurrentReport}
            className="px-3.5 py-2 rounded-[10px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#16A34A] text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="ph-btn-neutral px-3.5 py-2 text-[13px]"
          >
            <Printer className="w-3.5 h-3.5 text-[#0756D9]" /> Print
          </button>
        </div>
      </div>

      {/* Filter Bar — 3 clean filters + Apply Filters (Placement Drive filter intentionally removed) */}
      <div className="no-print ph-card p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Academic Year</label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs font-medium text-[#14233B] bg-white"
            >
              <option>2025 – 2026</option>
              <option>2024 – 2025</option>
              <option>2023 – 2024</option>
            </select>
          </div>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Department</label>
          <div className="relative">
            <Layers className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs font-medium text-[#14233B] bg-white"
            >
              <option>All Departments</option>
              <option>CSE</option>
              <option>IT</option>
              <option>ECE</option>
              <option>ME</option>
              <option>CE</option>
              <option>Finance</option>
            </select>
          </div>
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date Range</label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs font-medium text-[#14233B] bg-white"
            >
              <option>01 Apr 2025 – 31 Mar 2026</option>
              <option>Last 6 Months</option>
              <option>Last Quarter</option>
            </select>
          </div>
        </div>

        <div className="sm:col-span-2">
          <button
            onClick={loadReports}
            className="ph-btn-primary w-full py-2 text-xs"
          >
            <Filter className="w-3.5 h-3.5" /> Apply Filters
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalStudents ?? 0} label="Total Students" sublabel="Registered for placement" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.studentsPlaced ?? 0} label="Students Placed" sublabel="Successfully placed" tone="green" />
        <KpiCard icon={<Percent className="w-5 h-5" />} value={`${kpis.placementRate ?? 0}%`} label="Placement Rate" sublabel="Overall placement percentage" tone="purple" />
        <KpiCard icon={<Building2 className="w-5 h-5" />} value={kpis.companiesVisited ?? 0} label="Companies Visited" sublabel="Participating companies" tone="amber" />
        <KpiCard icon={<Award className="w-5 h-5" />} value={kpis.totalOffers ?? 0} label="Total Offers" sublabel="Offers received" tone="rose" />
      </div>

      {/* 4 Analytics Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 ph-card p-5">
          <div className="flex items-center gap-1.5 font-bold text-sm text-[#14233B] mb-3">
            <span>Placement Status</span>
            <Info className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <SvgDonutChart
            centerValue={`${kpis.placementRate ?? 0}%`}
            centerLabel="Placed"
            segments={[
              { label: "Placed", value: placedCount, color: "#0756D9" },
              { label: "Unplaced", value: unplacedCount, color: "#93C5FD" },
            ]}
          />
        </div>

        {/* Grouped Vertical Bar Chart matching screenshot */}
        <div className="lg:col-span-3 ph-card p-5 flex flex-col justify-between">
          <div className="font-bold text-sm text-[#14233B] mb-2">Department-wise Placement</div>
          <div className="flex items-end justify-around gap-2 min-h-[164px] pt-5 pb-1.5 border-b border-slate-100">
            {chartDepts.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No departments added yet
              </div>
            ) : (
              chartDepts.map((d) => {
                const totalH = d.totalStudents > 0 ? Math.max(10, Math.min(82, Math.round((d.totalStudents / maxDeptTotal) * 82))) : 4;
                const placedH = d.placed > 0 ? Math.max(6, Math.min(82, Math.round((d.placed / maxDeptTotal) * 82))) : 0;
                return (
                  <div key={d.id} className="flex flex-col items-center gap-1.5">
                    <div className="text-[11px] font-bold text-[#14233B] leading-none">{d.totalStudents}</div>
                    <div className="flex items-end gap-1 h-[86px]">
                      <div
                        className="w-3 rounded-t bg-[#0756D9]"
                        style={{ height: `${placedH}px` }}
                        title={`${d.code} Placed: ${d.placed}`}
                      />
                      <div
                        className="w-3 rounded-t bg-[#BFDBFE]"
                        style={{ height: `${totalH}px` }}
                        title={`${d.code} Total: ${d.totalStudents}`}
                      />
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600">{d.code}</div>
                  </div>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-center gap-4 pt-2 text-[10px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0756D9]" /> Placed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#BFDBFE]" /> Total
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 ph-card p-5">
          <div className="font-bold text-sm text-[#14233B] mb-2">Placement Trend (Last 4 Years)</div>
          <SvgLineChart
            points={(data.placementTrend || []).map((pt: any) => ({
              label: pt.year,
              value: pt.rate,
            }))}
          />
        </div>

        <div className="lg:col-span-2 ph-card p-5 space-y-3">
          <div className="font-bold text-sm text-[#14233B]">Salary Analysis (₹ LPA)</div>
          <div className="space-y-3 text-xs pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Crown className="w-3.5 h-3.5 text-amber-500" /> Highest
              </span>
              <span className="font-bold text-[#0756D9]">{data.salaryAnalysis?.highestPackage}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <BarChart3 className="w-3.5 h-3.5 text-[#64748B]" /> Average
              </span>
              <span className="font-bold text-[#0756D9]">{data.salaryAnalysis?.averagePackage}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <ChevronDown className="w-3.5 h-3.5 text-rose-500" /> Lowest
              </span>
              <span className="font-bold text-[#0756D9]">{data.salaryAnalysis?.lowestPackage}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Report Tabs — ONLY Department Report, Student Report, Company Report (Drive Report & Placement Summary removed!) */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "department", label: "Department Report", icon: <Layers className="w-3.5 h-3.5" /> },
          { key: "student", label: "Student Report", icon: <Users className="w-3.5 h-3.5" /> },
          { key: "company", label: "Company Report", icon: <Building2 className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setActiveTab(t.key as any);
              setTableSearch("");
            }}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-2 ${
              activeTab === t.key
                ? "bg-[#0756D9] text-white border-[#0756D9] shadow-sm"
                : "bg-white text-slate-700 border-[#D8E3F0] hover:bg-slate-50"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Bottom Report Table Card matching screenshot */}
      <div className="ph-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-[#14233B]">
            <Layers className="w-4 h-4 text-[#0756D9]" />
            <span>
              {activeTab === "department"
                ? "Department-wise Placement Report"
                : activeTab === "student"
                ? "Student Placement Report"
                : "Company-wise Recruitment Report"}
            </span>
          </div>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === "department" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Total Students</th>
                  <th className="py-2.5 px-3">Placed</th>
                  <th className="py-2.5 px-3">Unplaced</th>
                  <th className="py-2.5 px-3">Placement Rate</th>
                  <th className="py-2.5 px-3">Average Package</th>
                  <th className="py-2.5 px-3">Highest Package</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.departmentReport || [])
                  .filter((d: any) => d.department.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((d: any, idx: number) => (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-[#14233B]">{d.department}</td>
                      <td className="py-3 px-3 font-medium text-slate-700">{d.totalStudents}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                          {d.placed}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 font-semibold">
                          {d.unplaced}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FD] text-[#0756D9] font-bold">
                          {d.placementRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700">{d.avgPackage}</td>
                      <td className="py-3 px-3 font-bold text-[#14233B]">{d.highestPackage}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailRow({ type: "Department", title: d.department, row: d })}
                          className="px-3 py-1 rounded-lg border border-[#D8E3F0] text-[#0756D9] hover:bg-[#EDF4FD] font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTab === "student" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Roll No</th>
                  <th className="py-2.5 px-3">Branch</th>
                  <th className="py-2.5 px-3">CGPA</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Placed Company / Package</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.studentReport || [])
                  .filter((s: any) => `${s.full_name} ${s.enrollment_no}`.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((s: any, idx: number) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-[#14233B]">{s.full_name}</td>
                      <td className="py-3 px-3">{s.enrollment_no}</td>
                      <td className="py-3 px-3">{s.department_code}</td>
                      <td className="py-3 px-3 font-semibold">{s.cgpa}</td>
                      <td className="py-3 px-3"><StatusBadge status={s.latest_status} /></td>
                      <td className="py-3 px-3">
                        {s.placed_company ? `${s.placed_company} (${s.offer_package || "–"})` : "–"}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailRow({ type: "Student", title: s.full_name, row: s })}
                          className="px-3 py-1 rounded-lg border border-[#D8E3F0] text-[#0756D9] hover:bg-[#EDF4FD] font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTab === "company" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3">Industry</th>
                  <th className="py-2.5 px-3">Applications</th>
                  <th className="py-2.5 px-3">Shortlisted</th>
                  <th className="py-2.5 px-3">Selected</th>
                  <th className="py-2.5 px-3">Package Range</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.companyReport || [])
                  .filter((c: any) => c.company_name.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((c: any, idx: number) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-[#14233B]">{c.company_name}</td>
                      <td className="py-3 px-3">{c.industry}</td>
                      <td className="py-3 px-3">{c.total_applications}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                          {c.shortlisted}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FD] text-[#0756D9] font-bold">
                          {c.selected}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium">{c.package_range}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailRow({ type: "Company", title: c.company_name, row: c })}
                          className="px-3 py-1 rounded-lg border border-[#D8E3F0] text-[#0756D9] hover:bg-[#EDF4FD] font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Report Detail Modal */}
      <Modal
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={detailRow ? `${detailRow.type} Details – ${detailRow.title}` : ""}
      >
        {detailRow?.type === "Department" && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Total Students:</strong> {detailRow.row.totalStudents}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Placed:</strong> {detailRow.row.placed}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Unplaced:</strong> {detailRow.row.unplaced}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Placement Rate:</strong> {detailRow.row.placementRate}%</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Average Package:</strong> {detailRow.row.avgPackage}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Highest Package:</strong> {detailRow.row.highestPackage}</div>
          </div>
        )}
        {detailRow?.type === "Student" && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Roll No:</strong> {detailRow.row.enrollment_no}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Branch:</strong> {detailRow.row.department_code}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>CGPA:</strong> {detailRow.row.cgpa}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Status:</strong> {detailRow.row.latest_status}</div>
            <div className="col-span-2 p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]">
              <strong>Placement:</strong> {detailRow.row.placed_company ? `${detailRow.row.placed_company} (${detailRow.row.offer_package || "–"})` : "Not placed yet"}
            </div>
          </div>
        )}
        {detailRow?.type === "Company" && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Industry:</strong> {detailRow.row.industry}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Applications:</strong> {detailRow.row.total_applications}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Shortlisted:</strong> {detailRow.row.shortlisted}</div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Selected:</strong> {detailRow.row.selected}</div>
            <div className="col-span-2 p-3 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]"><strong>Package Range:</strong> {detailRow.row.package_range}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
