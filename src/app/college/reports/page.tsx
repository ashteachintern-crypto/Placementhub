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
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KpiCard,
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
  // ONLY 3 report tabs per college.pdf Page 8 annotation (Drive Report & Placement Summary removed!)
  const [activeTab, setActiveTab] = useState<"department" | "student" | "company">("department");
  const [tableSearch, setTableSearch] = useState("");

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">College Panel / Reports</div>
          <div className="flex items-center gap-2.5 mt-1">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          </div>
          <p className="text-sm text-slate-500">Placement analytics, performance and detailed reports.</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            onClick={exportCurrentReport}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Filter Bar — Placement Drive dropdown REMOVED per college.pdf Page 8 annotation! */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-card p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Academic Year</label>
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option>2025 – 2026</option>
            <option>2024 – 2025</option>
            <option>2023 – 2024</option>
          </select>
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Department</label>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option>All Departments</option>
            <option>CSE</option>
            <option>IT</option>
            <option>ECE</option>
            <option>ME</option>
            <option>CE</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Date Range</label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option>01 Apr 2025 – 31 Mar 2026</option>
            <option>Last 6 Months</option>
            <option>Last Quarter</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            onClick={loadReports}
            className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5" /> Apply Filters
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalStudents ?? 0} label="Total Students" sublabel="Registered for placement" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.studentsPlaced ?? 0} label="Students Placed" sublabel="Successfully placed" tone="green" />
        <KpiCard icon={<Percent className="w-5 h-5" />} value={`${kpis.placementRate ?? 0}%`} label="Placement Rate" sublabel="Overall placement %" tone="indigo" />
        <KpiCard icon={<Building2 className="w-5 h-5" />} value={kpis.companiesVisited ?? 0} label="Companies Visited" sublabel="Participating companies" tone="amber" />
        <KpiCard icon={<Award className="w-5 h-5" />} value={kpis.totalOffers ?? 0} label="Total Offers" sublabel="Offers received" tone="rose" />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-4">Placement Status</div>
          <SvgDonutChart
            centerValue={`${kpis.placementRate ?? 0}%`}
            centerLabel="Placed"
            segments={[
              { label: "Placed", value: placedCount, color: "#3B82F6" },
              { label: "Unplaced", value: unplacedCount, color: "#CBD5E1" },
            ]}
          />
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="font-bold text-sm text-slate-900">Department-wise Placement</div>
          <div className="space-y-2.5 pt-1">
            {(data.departmentReport || []).slice(0, 5).map((d: any) => (
              <div key={d.id} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">{d.code}</span>
                  <span className="font-semibold text-slate-900">{d.placementRate}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.max(8, d.placementRate)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-2">Placement Trend (Last 4 Years)</div>
          <SvgLineChart
            points={(data.placementTrend || []).map((pt: any) => ({
              label: pt.year,
              value: pt.rate,
            }))}
          />
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="font-bold text-sm text-slate-900">Salary Analysis</div>
          <div className="space-y-3 text-xs pt-1">
            <div>
              <div className="text-slate-400">Highest Package</div>
              <div className="text-base font-bold text-amber-600">{data.salaryAnalysis?.highestPackage}</div>
            </div>
            <div>
              <div className="text-slate-400">Average Package</div>
              <div className="text-base font-bold text-blue-600">{data.salaryAnalysis?.averagePackage}</div>
            </div>
            <div>
              <div className="text-slate-400">Lowest Package</div>
              <div className="text-base font-bold text-rose-600">{data.salaryAnalysis?.lowestPackage}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Report Tabs — ONLY Department Report, Student Report, Company Report (Drive Report & Placement Summary REMOVED per Page 8!) */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "department", label: "Department Report" },
          { key: "student", label: "Student Report" },
          { key: "company", label: "Company Report" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setActiveTab(t.key as any);
              setTableSearch("");
            }}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold border transition ${
              activeTab === t.key
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900">
            {activeTab === "department"
              ? "Department-wise Placement Report"
              : activeTab === "student"
              ? "Student Placement Report"
              : "Company-wise Recruitment Report"}
          </div>
          <input
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          {activeTab === "department" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Total Students</th>
                  <th className="py-2.5 px-3">Placed</th>
                  <th className="py-2.5 px-3">Unplaced</th>
                  <th className="py-2.5 px-3">Placement Rate</th>
                  <th className="py-2.5 px-3">Average Package</th>
                  <th className="py-2.5 px-3">Highest Package</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.departmentReport || [])
                  .filter((d: any) => d.department.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((d: any, idx: number) => (
                    <tr key={d.id}>
                      <td className="py-3 px-3">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{d.department}</td>
                      <td className="py-3 px-3">{d.totalStudents}</td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold">{d.placed}</td>
                      <td className="py-3 px-3 text-rose-600">{d.unplaced}</td>
                      <td className="py-3 px-3 font-bold text-blue-700">{d.placementRate}%</td>
                      <td className="py-3 px-3">{d.avgPackage}</td>
                      <td className="py-3 px-3 font-semibold">{d.highestPackage}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTab === "student" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Roll No</th>
                  <th className="py-2.5 px-3">Branch</th>
                  <th className="py-2.5 px-3">CGPA</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Placed Company / Package</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.studentReport || [])
                  .filter((s: any) => `${s.full_name} ${s.enrollment_no}`.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((s: any, idx: number) => (
                    <tr key={s.id}>
                      <td className="py-3 px-3">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{s.full_name}</td>
                      <td className="py-3 px-3">{s.enrollment_no}</td>
                      <td className="py-3 px-3">{s.department_code}</td>
                      <td className="py-3 px-3 font-semibold">{s.cgpa}</td>
                      <td className="py-3 px-3"><StatusBadge status={s.latest_status} /></td>
                      <td className="py-3 px-3">
                        {s.placed_company ? `${s.placed_company} (${s.offer_package || "–"})` : "–"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTab === "company" && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3">Industry</th>
                  <th className="py-2.5 px-3">Applications</th>
                  <th className="py-2.5 px-3">Shortlisted</th>
                  <th className="py-2.5 px-3">Selected</th>
                  <th className="py-2.5 px-3">Package Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.companyReport || [])
                  .filter((c: any) => c.company_name.toLowerCase().includes(tableSearch.toLowerCase()))
                  .map((c: any, idx: number) => (
                    <tr key={c.id}>
                      <td className="py-3 px-3">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{c.company_name}</td>
                      <td className="py-3 px-3">{c.industry}</td>
                      <td className="py-3 px-3">{c.total_applications}</td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold">{c.shortlisted}</td>
                      <td className="py-3 px-3 text-blue-700 font-bold">{c.selected}</td>
                      <td className="py-3 px-3 font-medium">{c.package_range}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
