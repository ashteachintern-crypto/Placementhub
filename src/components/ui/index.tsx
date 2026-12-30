"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X, ChevronLeft, ChevronRight } from "lucide-react";

/* ---------------- Toast Notifications ---------------- */
interface ToastItem {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

const ToastContext = createContext<{
  toast: (message: string, type?: "success" | "error" | "info") => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              item.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : item.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : "bg-blue-50 border-blue-200 text-blue-900"
            }`}
          >
            {item.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {item.type === "error" && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            {item.type === "info" && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
            <span className="flex-1">{item.message}</span>
            <button
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

/* ---------------- KPI Card ---------------- */
export function KpiCard({
  icon,
  value,
  label,
  sublabel,
  tone = "blue",
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  sublabel?: string;
  tone?: "blue" | "green" | "purple" | "amber" | "rose" | "indigo";
}) {
  const toneMap: Record<string, { bg: string; iconBg: string }> = {
    blue: { bg: "bg-white border-slate-200/90", iconBg: "bg-blue-50 text-blue-600" },
    green: { bg: "bg-emerald-50/40 border-emerald-100", iconBg: "bg-emerald-100 text-emerald-600" },
    purple: { bg: "bg-purple-50/40 border-purple-100", iconBg: "bg-purple-100 text-purple-600" },
    amber: { bg: "bg-amber-50/40 border-amber-100", iconBg: "bg-amber-100 text-amber-600" },
    rose: { bg: "bg-rose-50/40 border-rose-100", iconBg: "bg-rose-100 text-rose-600" },
    indigo: { bg: "bg-indigo-50/40 border-indigo-100", iconBg: "bg-indigo-100 text-indigo-600" },
  };
  const cls = toneMap[tone] || toneMap.blue;
  return (
    <div className={`rounded-xl border px-4 py-3.5 shadow-card flex items-center gap-3.5 ${cls.bg}`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${cls.iconBg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xl font-bold text-slate-900 leading-tight">{value}</div>
        <div className="text-xs font-medium text-slate-600 truncate">{label}</div>
        {sublabel && <div className="text-[11px] text-slate-400 truncate">{sublabel}</div>}
      </div>
    </div>
  );
}

/* ---------------- Status Badge ---------------- */
export function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (
    s.includes("accept") ||
    s.includes("shortlist") ||
    s.includes("schedul") ||
    s.includes("upcoming") ||
    s.includes("active") ||
    s.includes("verified") ||
    s.includes("connect") ||
    s.includes("attend") ||
    s.includes("publish")
  ) {
    cls = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (s.includes("invit") || s.includes("pending") || s.includes("draft") || s.includes("average")) {
    cls = "bg-amber-50 text-amber-700 border-amber-200";
  } else if (s.includes("hired") || s.includes("select") || s.includes("complet") || s.includes("interview") || s.includes("excellent")) {
    cls = "bg-blue-50 text-blue-700 border-blue-200";
  } else if (s.includes("reject") || s.includes("cancel") || s.includes("miss") || s.includes("closed") || s.includes("poor")) {
    cls = "bg-rose-50 text-rose-700 border-rose-200";
  } else if (s.includes("progress") || s.includes("good")) {
    cls = "bg-indigo-50 text-indigo-700 border-indigo-200";
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
      <div className={`bg-white rounded-2xl shadow-xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Pagination ---------------- */
export function PaginationBar({
  total,
  page,
  pageSize,
  onPageChange,
  label = "items",
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  label?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-xs text-slate-500">
      <span>
        Showing {start} – {end} of {total} {label}
      </span>
      <div className="flex items-center gap-1">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-7 h-7 rounded-lg font-medium border ${
              p === page
                ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ---------------- Student College Connection Gate Card ---------------- */
export function CollegeGateCard({
  latestJoinRequest,
  featureLabel,
  ctaHref = "/student/college",
}: {
  latestJoinRequest?: any;
  featureLabel: string;
  ctaHref?: string;
}) {
  const isPending = latestJoinRequest?.status === "Pending";
  const isRejected = latestJoinRequest?.status === "Rejected";

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-card p-7 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#EBF3FF] text-[#1D63ED] flex items-center justify-center mx-auto">
          {isPending ? (
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18M5 21V9l7-4 7 4v12M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="text-lg font-bold text-[#0F172A]">
              {isPending
                ? "College Approval Pending"
                : isRejected
                ? "College Request Rejected"
                : "College not connected yet"}
            </h2>
            {latestJoinRequest?.status && <StatusBadge status={latestJoinRequest.status} />}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            {isPending ? (
              <>
                Your join request to{" "}
                <span className="font-semibold text-slate-700">
                  {latestJoinRequest.college_name} ({latestJoinRequest.college_code})
                </span>{" "}
                is awaiting admin approval. Once accepted,{" "}
                <span className="font-medium text-slate-700">{featureLabel}</span> will appear automatically.
              </>
            ) : isRejected ? (
              <>
                Your request to{" "}
                <span className="font-semibold text-slate-700">{latestJoinRequest.college_name}</span> was
                rejected. Please update your details and resubmit your join request to unlock{" "}
                <span className="font-medium text-slate-700">{featureLabel}</span>.
              </>
            ) : (
              <>
                You are not linked with any college/institute yet. Send a{" "}
                <span className="font-medium text-slate-700">Request to Join College</span> and wait for
                college acceptance before{" "}
                <span className="font-medium text-slate-700">{featureLabel}</span> is shown.
              </>
            )}
          </p>
        </div>

        {isRejected && latestJoinRequest?.rejection_reason && (
          <div className="text-left rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800 max-w-lg mx-auto">
            <strong>Rejection Reason:</strong> {latestJoinRequest.rejection_reason}
          </div>
        )}

        <div className="pt-1">
          <a
            href={ctaHref}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-[#1751C8] text-white text-xs font-semibold shadow-sm transition"
          >
            {isPending ? "View Request Status" : isRejected ? "Correct & Resubmit Request" : "+ Request to Join College"}
          </a>
        </div>
      </div>

      <div className="rounded-xl bg-[#FFF9EB] border border-[#FDE68A] px-4 py-3 text-xs text-slate-700 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>Note:</strong> College details, placement drives, schedules, meetings, feedback, and placement
          messaging become visible only after you submit a join request and your college approves it.
        </span>
      </div>
    </div>
  );
}

/* ---------------- Lightweight SVG Charts ---------------- */
export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function SvgDonutChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="18" />
          {segments.map((seg, idx) => {
            const pct = seg.value / total;
            const dash = pct * circumference;
            const el = (
              <circle
                key={idx}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-slate-900">{centerValue}</span>
          <span className="text-[11px] text-slate-500">{centerLabel}</span>
        </div>
      </div>
      <div className="space-y-2 flex-1 w-full">
        {segments.map((seg, idx) => {
          const pct = Math.round((seg.value / total) * 1000) / 10;
          return (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                <span>{seg.label}</span>
              </div>
              <span className="font-semibold text-slate-800">
                {seg.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SvgLineChart({
  points,
}: {
  points: { label: string; value: number }[];
}) {
  if (points.length === 0) return null;
  const maxVal = Math.max(...points.map((p) => p.value), 100);
  const w = 320;
  const h = 130;
  const padX = 28;
  const padY = 20;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const coords = points.map((p, i) => {
    const x = padX + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = padY + innerH - (p.value / maxVal) * innerH;
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36">
      {[0, 0.5, 1].map((t, i) => {
        const y = padY + innerH * (1 - t);
        return <line key={i} x1={padX} y1={y} x2={w - padX} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />;
      })}
      <polyline fill="none" stroke="#2563EB" strokeWidth="2.5" points={polyline} />
      {coords.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r="4" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
          <text x={c.x} y={c.y - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E293B">
            {c.value}%
          </text>
          <text x={c.x} y={h - 4} textAnchor="middle" fontSize="9.5" fill="#64748B">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---------------- CSV Export Helper ---------------- */
export function exportRowsToCsv(filename: string, rows: Record<string, any>[]) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r[h] ?? "";
          const escaped = String(val).replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
