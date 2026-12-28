"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  ClipboardList,
  CheckCircle2,
  Calendar,
  Award,
  XCircle,
  Download,
  Printer,
  TrendingUp,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, SvgDonutChart, SvgLineChart, exportRowsToCsv, useToast } from "@/components/ui";

export default function CompanyReportsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch("/company/reports")
      .then(setData)
      .catch((e) => toast(e.message || "Failed to load reports", "error"));
  }, [toast]);

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading company reports...</div>;
  const kpis = data.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">Company Panel / Reports</div>
          <div className="flex items-center gap-2.5 mt-1">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          </div>
          <p className="text-sm text-slate-500">
            Analyze your placement activities, hiring performance and engagement with colleges.
          </p>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            onClick={() => {
              exportRowsToCsv("Company_Hiring_Report.csv", data.collegeWise || []);
              toast("Report exported to CSV!");
            }}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <KpiCard icon={<ClipboardList className="w-5 h-5" />} value={kpis.totalApplications ?? 0} label="Total Applications" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="green" />
        <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.interviews ?? 0} label="Interviews" tone="indigo" />
        <KpiCard icon={<Award className="w-5 h-5" />} value={kpis.hired ?? 0} label="Hired / Selected" tone="purple" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={kpis.rejected ?? 0} label="Rejected" tone="rose" />
        <KpiCard icon={<TrendingUp className="w-5 h-5" />} value={kpis.avgPackage || "₹8.4 LPA"} label="Avg. Package" tone="amber" />
      </div>

      {/* Middle Charts Row (company.pdf Page 12) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="font-bold text-sm text-slate-900">Hiring Funnel</div>
          {[
            { label: "Applications", count: kpis.totalApplications || 1, pct: 100, color: "bg-blue-600" },
            { label: "Shortlisted", count: kpis.shortlisted || 0, pct: 65, color: "bg-blue-500" },
            { label: "Interviewed", count: kpis.interviews || 0, pct: 45, color: "bg-indigo-500" },
            { label: "Selected", count: kpis.hired || 0, pct: 28, color: "bg-emerald-500" },
          ].map((stage) => (
            <div key={stage.label} className="text-xs">
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">{stage.label}</span>
                <span className="font-bold text-slate-900">{stage.count}</span>
              </div>
              <div className="h-3 rounded-lg bg-slate-100 overflow-hidden">
                <div className={`h-full ${stage.color} rounded-lg`} style={{ width: `${stage.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-2">Application Trend</div>
          <SvgLineChart
            points={[
              { label: "Sep", value: 42 },
              { label: "Oct", value: 58 },
              { label: "Nov", value: 84 },
              { label: "Dec", value: 72 },
            ]}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-3">Applications by Status</div>
          <SvgDonutChart
            centerValue={kpis.totalApplications ?? 0}
            centerLabel="Applications"
            segments={[
              { label: "Shortlisted", value: kpis.shortlisted ?? 0, color: "#10B981" },
              { label: "Interviews", value: kpis.interviews ?? 0, color: "#3B82F6" },
              { label: "Selected", value: kpis.hired ?? 0, color: "#6366F1" },
              { label: "Rejected", value: kpis.rejected ?? 0, color: "#EF4444" },
            ]}
          />
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-3">College-wise Hiring</div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <th className="py-2 px-2">College</th>
                <th className="py-2 px-2">Applications</th>
                <th className="py-2 px-2">Shortlisted</th>
                <th className="py-2 px-2">Selected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.collegeWise || []).map((row: any, i: number) => (
                <tr key={i}>
                  <td className="py-2.5 px-2 font-semibold text-slate-900">{row.college}</td>
                  <td className="py-2.5 px-2">{row.applications}</td>
                  <td className="py-2.5 px-2 text-emerald-700 font-semibold">{row.shortlisted}</td>
                  <td className="py-2.5 px-2 text-blue-700 font-bold">{row.selected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <div className="font-bold text-sm text-slate-900 mb-3">Role-wise Selection &amp; Package Analysis</div>
          <table className="w-full text-left text-xs mb-4">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <th className="py-2 px-2">Job Role</th>
                <th className="py-2 px-2">Applications</th>
                <th className="py-2 px-2">Selected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.roleWise || []).map((row: any, i: number) => (
                <tr key={i}>
                  <td className="py-2.5 px-2 font-semibold text-slate-900">{row.role}</td>
                  <td className="py-2.5 px-2">{row.applications}</td>
                  <td className="py-2.5 px-2 text-blue-700 font-bold">{row.selected}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="p-2.5 rounded-xl bg-amber-50">
              <div className="text-slate-500">Highest</div>
              <div className="font-bold text-amber-700">{data.packageAnalysis?.highest}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50">
              <div className="text-slate-500">Average</div>
              <div className="font-bold text-blue-700">{data.packageAnalysis?.average}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50">
              <div className="text-slate-500">Lowest</div>
              <div className="font-bold text-rose-700">{data.packageAnalysis?.lowest}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
