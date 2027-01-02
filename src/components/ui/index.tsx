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
            className={`pointer-events-auto flex items-center gap-2.5 rounded-[12px] px-4 py-3 text-[13px] font-medium shadow-lg border transition-all ${
              item.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-[#14233B]"
                : item.type === "error"
                ? "bg-red-50 border-red-200 text-[#14233B]"
                : "bg-[#DCEBFC] border-[#D8E3F0] text-[#14233B]"
            }`}
          >
            {item.type === "success" && <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />}
            {item.type === "error" && <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />}
            {item.type === "info" && <Info className="w-4 h-4 text-[#0756D9] shrink-0" />}
            <span className="flex-1">{item.message}</span>
            <button
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              className="text-[#64748B] hover:text-[#14233B]"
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

/* ---------------- Global Confirmation Popup ("Are you sure?") ---------------- */
export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: "primary" | "danger" | "warning";
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

const ConfirmContext = createContext<((opts: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...opts, resolve });
    });
  }, []);

  const finish = (result: boolean) => {
    if (!pending) return;
    pending.resolve(result);
    setPending(null);
  };

  const tone = pending?.tone || "primary";
  const iconCls =
    tone === "danger"
      ? "bg-rose-50 text-[#DC2626] border-rose-200"
      : tone === "warning"
      ? "bg-amber-50 text-amber-600 border-amber-200"
      : "bg-[#DCEBFC] text-[#0756D9] border-[#BFD7F8]";
  const confirmBtnCls =
    tone === "danger"
      ? "bg-[#DC2626] hover:bg-red-700 text-white"
      : tone === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-[#0756D9] hover:bg-[#0649BA] text-white";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#14233B]/45 backdrop-blur-[2px]">
          <div className="bg-white rounded-[16px] shadow-xl border border-[#D8E3F0] w-full max-w-md overflow-hidden">
            <div className="px-5 pt-5 pb-4 flex items-start gap-3.5">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconCls}`}>
                {tone === "danger" ? (
                  <AlertCircle className="w-5 h-5" />
                ) : tone === "warning" ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-bold text-[#082F63]">{pending.title}</h3>
                <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">{pending.message}</p>
              </div>
              <button
                type="button"
                onClick={() => finish(false)}
                className="p-1 rounded-lg text-[#64748B] hover:text-[#14233B] hover:bg-[#EAF3FF]"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-3.5 bg-[#F8FBFF] border-t border-[#D8E3F0] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => finish(false)}
                className="px-4 py-2 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#14233B]"
              >
                {pending.cancelText || "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => finish(true)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${confirmBtnCls}`}
              >
                {pending.confirmText || "Yes, Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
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
  const toneMap: Record<string, string> = {
    blue: "bg-[#DCEBFC] text-[#0756D9]",
    green: "bg-emerald-50 text-[#16A34A]",
    purple: "bg-violet-50 text-[#7C3AED]",
    amber: "bg-amber-50 text-[#F59E0B]",
    rose: "bg-red-50 text-[#DC2626]",
    indigo: "bg-[#E8F0FE] text-[#2563EB]",
  };
  const iconCls = toneMap[tone] || toneMap.blue;
  return (
    <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-3 py-3.5 sm:px-4 sm:py-4 min-h-[80px] sm:min-h-[84px] shadow-card flex items-center gap-2.5 sm:gap-3.5">
      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-[10px] flex items-center justify-center shrink-0 ${iconCls}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[20px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">{value}</div>
        <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">{label}</div>
        {sublabel && <div className="text-[11px] sm:text-[12px] text-[#64748B]/90 leading-snug mt-0.5">{sublabel}</div>}
      </div>
    </div>
  );
}

/* ---------------- Status Badge ---------------- */
export function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  let cls = "bg-slate-100 text-[#64748B] border-[#D8E3F0]";
  if (
    s.includes("select") ||
    s.includes("hired") ||
    s.includes("accept") ||
    s.includes("verified") ||
    s.includes("connect") ||
    s.includes("attend") ||
    s.includes("publish") ||
    s.includes("submit") ||
    s.includes("excellent")
  ) {
    cls = "bg-emerald-50 text-[#16A34A] border-emerald-200";
  } else if (
    s.includes("shortlist") ||
    s.includes("interview") ||
    s.includes("schedul") ||
    s.includes("upcoming") ||
    s.includes("active") ||
    s.includes("complet") ||
    s.includes("progress") ||
    s.includes("good")
  ) {
    cls = "bg-[#DCEBFC] text-[#0756D9] border-[#BFD7F8]";
  } else if (s.includes("invit") || s.includes("pending") || s.includes("draft") || s.includes("average")) {
    cls = "bg-amber-50 text-[#D97706] border-amber-200";
  } else if (s.includes("reject") || s.includes("cancel") || s.includes("miss") || s.includes("closed") || s.includes("poor")) {
    cls = "bg-red-50 text-[#DC2626] border-red-200";
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border whitespace-nowrap ${cls}`}>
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 bg-[#14233B]/45 backdrop-blur-[2px]">
      <div className={`bg-white rounded-[16px] shadow-xl border border-[#D8E3F0] w-full ${maxWidth} max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-start justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#D8E3F0]">
          <div>
            <h3 className="text-[17px] sm:text-[18px] font-semibold text-[#082F63]">{title}</h3>
            {subtitle && <p className="text-[12.5px] sm:text-[13px] text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-[#64748B] hover:text-[#14233B] hover:bg-[#EAF3FF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-[#F8FBFF] border-t border-[#D8E3F0] flex flex-wrap items-center justify-end gap-2">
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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-[13px] font-medium text-[#64748B]">
      <span>
        Showing {start} – {end} of {total} {label}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white text-[#14233B] hover:bg-[#EAF3FF] disabled:opacity-40 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-8 h-8 rounded-[8px] text-[13px] font-semibold border transition-colors ${
              p === page
                ? "bg-[#0756D9] text-white border-[#0756D9]"
                : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white text-[#14233B] hover:bg-[#EAF3FF] disabled:opacity-40 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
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
      <div className="ph-card p-7 text-center space-y-4">
        <div className="w-12 h-12 rounded-[12px] bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center mx-auto">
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
            <h2 className="ph-section-title">
              {isPending
                ? "College Approval Pending"
                : isRejected
                ? "College Request Rejected"
                : "College not connected yet"}
            </h2>
            {latestJoinRequest?.status && <StatusBadge status={latestJoinRequest.status} />}
          </div>
          <p className="text-[14px] text-[#64748B] max-w-md mx-auto leading-relaxed">
            {isPending ? (
              <>
                Your join request to{" "}
                <span className="font-semibold text-[#14233B]">
                  {latestJoinRequest.college_name} ({latestJoinRequest.college_code})
                </span>{" "}
                is awaiting admin approval. Once accepted,{" "}
                <span className="font-medium text-[#14233B]">{featureLabel}</span> will appear automatically.
              </>
            ) : isRejected ? (
              <>
                Your request to{" "}
                <span className="font-semibold text-[#14233B]">{latestJoinRequest.college_name}</span> was
                rejected. Please update your details and resubmit your join request to unlock{" "}
                <span className="font-medium text-[#14233B]">{featureLabel}</span>.
              </>
            ) : (
              <>
                You are not linked with any college/institute yet. Send a{" "}
                <span className="font-medium text-[#14233B]">Request to Join College</span> and wait for
                college acceptance before{" "}
                <span className="font-medium text-[#14233B]">{featureLabel}</span> is shown.
              </>
            )}
          </p>
        </div>

        {isRejected && latestJoinRequest?.rejection_reason && (
          <div className="text-left rounded-[10px] bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-[#DC2626] max-w-lg mx-auto">
            <strong>Rejection Reason:</strong> {latestJoinRequest.rejection_reason}
          </div>
        )}

        <div className="pt-1">
          <a
            href={ctaHref}
            className="ph-btn-primary px-5 py-2.5"
          >
            {isPending ? "View Request Status" : isRejected ? "Correct & Resubmit Request" : "+ Request to Join College"}
          </a>
        </div>
      </div>

      <div className="rounded-[12px] bg-amber-50 border border-amber-200 px-4 py-3 text-[13px] text-[#14233B] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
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
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#D8E3F0" strokeWidth="18" />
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
          <span className="text-xl font-bold text-[#14233B]">{centerValue}</span>
          <span className="text-[12px] text-[#64748B]">{centerLabel}</span>
        </div>
      </div>
      <div className="space-y-2 flex-1 w-full">
        {segments.map((seg, idx) => {
          const pct = Math.round((seg.value / total) * 1000) / 10;
          return (
            <div key={idx} className="flex items-center justify-between text-[13px]">
              <div className="flex items-center gap-2 text-[#14233B]">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                <span>{seg.label}</span>
              </div>
              <span className="font-semibold text-[#14233B]">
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
        return <line key={i} x1={padX} y1={y} x2={w - padX} y2={y} stroke="#D8E3F0" strokeDasharray="3 3" />;
      })}
      <polyline fill="none" stroke="#0756D9" strokeWidth="2.5" points={polyline} />
      {coords.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r="4" fill="#FFFFFF" stroke="#0756D9" strokeWidth="2.5" />
          <text x={c.x} y={c.y - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="#14233B">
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
