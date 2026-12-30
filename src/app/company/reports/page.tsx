"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Users,
  CheckCircle2,
  Calendar,
  User,
  XCircle,
  Download,
  Printer,
  TrendingUp,
  Filter,
  Landmark,
  Briefcase,
  Layers,
  Info,
  Crown,
  ArrowDown,
  Coins,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, SvgDonutChart, exportRowsToCsv, useToast } from "@/components/ui";

export default function CompanyReportsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);

  const [academicYear, setAcademicYear] = useState("2025 – 2026");
  const [college, setCollege] = useState("All Colleges");
  const [jobRole, setJobRole] = useState("All Roles");
  const [program, setProgram] = useState("All Programs");
  const [dateRange, setDateRange] = useState("01 Apr 2025 – 31 Mar 2026");

  const loadReports = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        academicYear,
        college,
        role: jobRole,
        program,
        dateRange,
      });
      const res = await apiFetch(`/company/reports?${qs.toString()}`);
      setData(res);
    } catch (err: any) {
      toast(err.message || "Failed to load reports", "error");
    }
  }, [academicYear, college, jobRole, program, dateRange, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!data) {
    return <div className="p-8 text-sm text-slate-400">Loading company reports...</div>;
  }

  const kpis = data.kpis || {};
  const totalApps = Math.max(kpis.totalApplications ?? 0, 0);
  const pct = (val: number) => (totalApps > 0 ? ((val / totalApps) * 100).toFixed(1) : "0.0");

  const trendPoints: { label: string; value: number }[] = data.applicationTrend || [];
  const maxTrend = Math.max(...trendPoints.map((p) => p.value), 100);
  const pkgBuckets: { label: string; count: number }[] = data.packageBuckets || [
    { label: "₹3–5 LPA", count: 0 },
    { label: "₹5–8 LPA", count: 0 },
    { label: "₹8–12 LPA", count: 0 },
    { label: "₹12+ LPA", count: 0 },
  ];
  const maxBucket = Math.max(...pkgBuckets.map((b) => b.count), 1);

  return (
    <div className="space-y-5">
      {/* Header matching screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#64748B]">Company Panel / Reports</div>
          <div className="flex items-center gap-2.5 mt-1">
            <BarChart3 className="w-6 h-6 text-[#1D63ED]" />
            <h1 className="text-[26px] font-bold text-[#0F172A] tracking-tight">Reports</h1>
          </div>
          <p className="text-[13px] text-[#64748B] mt-0.5">
            Analyze your placement activities, hiring performance and engagement with colleges.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            onClick={() => {
              exportRowsToCsv("Company_Hiring_Report.csv", data.collegeWise || []);
              toast("Report exported to CSV!");
            }}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button onClick={() => window.print()} className="ph-btn-secondary px-3.5 py-2 text-xs">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* 5-Filter Bar + Apply Filters matching screenshot */}
      <div className="no-print ph-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Academic Year</label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] bg-white"
            >
              <option>2025 – 2026</option>
              <option>2024 – 2025</option>
              <option>2023 – 2024</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">College</label>
          <div className="relative">
            <Landmark className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] bg-white"
            >
              <option>All Colleges</option>
              {(data.filterOptions?.colleges || []).map((c: string) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Job Role</label>
          <div className="relative">
            <Briefcase className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] bg-white"
            >
              <option>All Roles</option>
              {(data.filterOptions?.roles || []).map((r: string) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Department / Program</label>
          <div className="relative">
            <Layers className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] bg-white"
            >
              <option>All Programs</option>
              {(data.filterOptions?.programs || ["CSE", "IT", "ECE", "ME", "CE", "Finance"]).map((p: string) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date Range</label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#0F172A] bg-white"
            >
              <option>01 Apr 2025 – 31 Mar 2026</option>
              <option>Last 6 Months</option>
              <option>Last Quarter</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <button onClick={loadReports} className="ph-btn-primary w-full py-2 text-xs">
            <Filter className="w-3.5 h-3.5" /> Apply Filters
          </button>
        </div>
      </div>

      {/* 6 KPI Cards Row matching screenshot */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalApplications ?? 0} label="Total Applications" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="green" />
        <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.interviews ?? 0} label="Interviews" tone="blue" />
        <KpiCard icon={<User className="w-5 h-5" />} value={kpis.hired ?? 0} label="Hired / Selected" tone="purple" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={kpis.rejected ?? 0} label="Rejected" tone="rose" />
        <KpiCard icon={<Coins className="w-5 h-5" />} value={kpis.avgPackage || "₹8.4 LPA"} label="Avg. Package" tone="amber" />
      </div>

      {/* Middle Charts Row: Hiring Funnel | Application Trend | Applications by Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: Trapezoid Hiring Funnel matching screenshot */}
        <div className="lg:col-span-4 ph-card p-5 space-y-3">
          <div className="flex items-center gap-1.5 font-bold text-sm text-[#0F172A]">
            <Info className="w-4 h-4 text-[#1D63ED]" />
            <span>Hiring Funnel</span>
          </div>
          <div className="space-y-1.5 pt-1">
            {[
              {
                label: "Applications",
                count: kpis.totalApplications ?? 0,
                pctLabel: "",
                width: "100%",
                color: "bg-[#1D63ED]",
                clip: "polygon(0 0, 100% 0, 92% 100%, 8% 100%)",
              },
              {
                label: "Shortlisted",
                count: kpis.shortlisted ?? 0,
                pctLabel: `(${pct(kpis.shortlisted ?? 0)}%)`,
                width: "84%",
                color: "bg-[#2563EB]",
                clip: "polygon(0 0, 100% 0, 91% 100%, 9% 100%)",
              },
              {
                label: "Interviewed",
                count: kpis.interviews ?? 0,
                pctLabel: `(${pct(kpis.interviews ?? 0)}%)`,
                width: "69%",
                color: "bg-[#3B82F6]",
                clip: "polygon(0 0, 100% 0, 90% 100%, 10% 100%)",
              },
              {
                label: "Selected",
                count: kpis.hired ?? 0,
                pctLabel: `(${pct(kpis.hired ?? 0)}%)`,
                width: "54%",
                color: "bg-[#60A5FA]",
                clip: "polygon(0 0, 100% 0, 88% 100%, 12% 100%)",
              },
            ].map((stage) => (
              <div key={stage.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                <div className="col-span-7 flex justify-center">
                  <div
                    className={`${stage.color} text-white font-semibold py-2 text-center shadow-sm`}
                    style={{ width: stage.width, clipPath: stage.clip }}
                  >
                    {stage.label}
                  </div>
                </div>
                <div className="col-span-5 text-right font-bold text-[#0F172A] tabular-nums">
                  {stage.count} <span className="text-slate-500 font-semibold">{stage.pctLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Application Trend Area-Line Chart matching screenshot */}
        <div className="lg:col-span-4 ph-card p-5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-sm text-[#0F172A]">
            <TrendingUp className="w-4 h-4 text-[#1D63ED]" />
            <span>Application Trend</span>
          </div>
          {trendPoints.length > 0 && (
            <svg viewBox="0 0 340 165" className="w-full h-44">
              <defs>
                <linearGradient id="compTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 20, 40, 60, 80, 100].map((tick) => {
                const y = 135 - (tick / 100) * 110;
                return (
                  <g key={tick}>
                    <line x1="34" y1={y} x2="325" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                    <text x="26" y={y + 3} textAnchor="end" fontSize="9.5" fill="#64748B">
                      {tick}
                    </text>
                  </g>
                );
              })}
              {(() => {
                const coords = trendPoints.map((p, i) => {
                  const x = 44 + (trendPoints.length === 1 ? 135 : (i / (trendPoints.length - 1)) * 270);
                  const clamped = Math.min(100, Math.round((p.value / maxTrend) * 100));
                  const y = 135 - (clamped / 100) * 110;
                  return { ...p, x, y };
                });
                const linePts = coords.map((c) => `${c.x},${c.y}`).join(" ");
                const areaPts = `${coords[0].x},135 ${linePts} ${coords[coords.length - 1].x},135`;
                return (
                  <>
                    <polygon fill="url(#compTrendFill)" points={areaPts} />
                    <polyline fill="none" stroke="#1D63ED" strokeWidth="2.5" points={linePts} />
                    {coords.map((c, idx) => (
                      <g key={idx}>
                        <circle cx={c.x} cy={c.y} r="3.8" fill="#FFFFFF" stroke="#1D63ED" strokeWidth="2.2" />
                        <text x={c.x} y="153" textAnchor="middle" fontSize="9.5" fill="#475569">
                          {c.label}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          )}
        </div>

        {/* Card 3: Applications by Status Donut matching screenshot */}
        <div className="lg:col-span-4 ph-card p-5 space-y-3">
          <div className="font-bold text-sm text-[#0F172A]">Applications by Status</div>
          <SvgDonutChart
            centerValue={kpis.totalApplications ?? 0}
            centerLabel="Applications"
            segments={[
              { label: "Shortlisted", value: kpis.shortlisted ?? 0, color: "#22C55E" },
              { label: "Interviewed", value: kpis.interviews ?? 0, color: "#2563EB" },
              { label: "Selected", value: kpis.hired ?? 0, color: "#8B5CF6" },
              { label: "Rejected", value: kpis.rejected ?? 0, color: "#EF4444" },
            ]}
          />
        </div>
      </div>

      {/* Middle Tables Row: College-wise Hiring | Department / Program-wise Hiring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 ph-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <Landmark className="w-4 h-4 text-[#1D63ED]" />
            <span>College-wise Hiring</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">College</th>
                  <th className="py-2 px-2">Applications</th>
                  <th className="py-2 px-2">Shortlisted</th>
                  <th className="py-2 px-2">Selected</th>
                  <th className="py-2 px-2 text-right">Placement Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.collegeWise || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 text-center text-slate-400">
                      No college hiring records for selected filter.
                    </td>
                  </tr>
                ) : (
                  (data.collegeWise || []).map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2 text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-2 font-semibold text-[#0F172A]">{row.college}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-700">{row.applications}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-700">{row.shortlisted}</td>
                      <td className="py-2.5 px-2 font-bold text-[#0F172A]">{row.selected}</td>
                      <td className="py-2.5 px-2 text-right">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FF] text-[#1D63ED] font-bold">
                          {row.placementRate ?? pct(row.selected)}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 ph-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <Layers className="w-4 h-4 text-[#1D63ED]" />
            <span>Department / Program-wise Hiring</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">Program / Department</th>
                  <th className="py-2 px-2">Applications</th>
                  <th className="py-2 px-2">Selected</th>
                  <th className="py-2 px-2 text-right">Placement Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.departmentWise || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-slate-400">
                      No department records for selected filter.
                    </td>
                  </tr>
                ) : (
                  (data.departmentWise || []).map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2 text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-2 font-semibold text-[#0F172A]">{row.department}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-700">{row.applications}</td>
                      <td className="py-2.5 px-2 font-bold text-[#0F172A]">{row.selected}</td>
                      <td className="py-2.5 px-2 text-right">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FF] text-[#1D63ED] font-bold">
                          {row.placementRate ?? pct(row.selected)}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Row: Role-wise Selection | Package Analysis (Selected Candidates) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 ph-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <Briefcase className="w-4 h-4 text-[#1D63ED]" />
            <span>Role-wise Selection</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">Job Role</th>
                  <th className="py-2 px-2">Applications</th>
                  <th className="py-2 px-2">Selected</th>
                  <th className="py-2 px-2 text-right">Avg. Package</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.roleWise || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-slate-400">
                      No role data available.
                    </td>
                  </tr>
                ) : (
                  (data.roleWise || []).map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2 text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-2 font-semibold text-[#0F172A]">{row.role}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-700">{row.applications}</td>
                      <td className="py-2.5 px-2 font-bold text-[#0F172A]">{row.selected}</td>
                      <td className="py-2.5 px-2 text-right font-bold text-[#0F172A]">
                        {row.avgPackage || data.packageAnalysis?.average}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 ph-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <BarChart3 className="w-4 h-4 text-[#1D63ED]" />
            <span>Package Analysis (Selected Candidates)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-5 space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#FFF9EB] border border-[#FDE68A]/70 flex items-center gap-3">
                <span className="p-2 rounded-lg bg-amber-100 text-amber-600 shrink-0">
                  <Crown className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-slate-600">Highest Package</div>
                  <div className="text-base font-bold text-[#0F172A]">{data.packageAnalysis?.highest}</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] flex items-center gap-3">
                <span className="p-2 rounded-lg bg-blue-100 text-[#1D63ED] shrink-0">
                  <Layers className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-slate-600">Average Package</div>
                  <div className="text-base font-bold text-[#0F172A]">{data.packageAnalysis?.average}</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF5FF] border border-purple-200/70 flex items-center gap-3">
                <span className="p-2 rounded-lg bg-rose-100 text-rose-600 shrink-0">
                  <ArrowDown className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-slate-600">Lowest Package</div>
                  <div className="text-base font-bold text-[#0F172A]">{data.packageAnalysis?.lowest}</div>
                </div>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2">
              <div className="text-xs font-bold text-[#0F172A] text-center">
                Selected Candidates by Package Range
              </div>
              <div className="flex items-end justify-around gap-3 h-36 pt-5 pb-1 border-b border-slate-100">
                {pkgBuckets.map((b) => {
                  const barH = b.count === 0 ? 6 : Math.max(20, Math.round((b.count / maxBucket) * 92));
                  return (
                    <div key={b.label} className="flex flex-col items-center gap-1.5 flex-1">
                      <span className="text-xs font-bold text-[#0F172A]">{b.count}</span>
                      <div
                        className="w-10 rounded-t-md bg-gradient-to-t from-[#1D63ED] to-[#3B82F6]"
                        style={{ height: `${barH}px` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-around gap-2 text-[10px] font-semibold text-slate-600 text-center">
                {pkgBuckets.map((b) => (
                  <span key={b.label} className="flex-1">
                    {b.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
