"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Video,
  XCircle,
  Plus,
  Search,
  Clock,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, StatusBadge, SvgDonutChart, useToast } from "@/components/ui";

export default function CompanyInterviewsPage() {
  const { toast } = useToast();
  const [interviews, setInterviews] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({});
  const [colleges, setColleges] = useState<any[]>([]);
  const [tab, setTab] = useState("Scheduled");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    collegeId: "",
    roundTitle: "",
    interviewType: "Technical",
    roleTitle: "",
    scheduledDate: "",
    startTime: "",
    endTime: "",
    mode: "Online",
    locationOrVenue: "",
  });

  const load = useCallback(async () => {
    try {
      const [intRes, colRes] = await Promise.all([
        apiFetch("/company/interviews"),
        apiFetch("/company/colleges"),
      ]);
      setInterviews(intRes.interviews || []);
      setCounts(intRes.counts || {});
      setColleges(colRes.colleges || []);
      if (colRes.colleges?.[0] && !form.collegeId) {
        setForm((prev) => ({ ...prev, collegeId: String(colRes.colleges[0].id) }));
      }
    } catch (err: any) {
      toast(err.message || "Failed to load interviews", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return interviews.filter((i) => {
      if (tab !== "All" && i.status !== tab) return false;
      if (
        search &&
        !`${i.student_name || ""} ${i.college_name} ${i.round_title} ${i.role_title}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [interviews, tab, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/company/interviews", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast("Interview round scheduled!");
      setCreateOpen(false);
      load();
    } catch (err: any) {
      toast(err.message || "Failed to create interview", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">Company Panel / Interview Management</div>
          <div className="flex items-center gap-2.5 mt-1">
            <CalendarClock className="w-6 h-6 text-[#0756D9]" />
            <h1 className="ph-page-title">Interview Management</h1>
          </div>
          <p className="text-[14px] text-[#64748B] mt-1">Schedule, conduct and manage interviews for shortlisted candidates.</p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="ph-btn-primary px-4 py-2"
        >
          <Plus className="w-4 h-4" /> Create Interview
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <KpiCard icon={<CalendarClock className="w-5 h-5" />} value={counts.total ?? 0} label="Total Interviews" tone="blue" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.scheduled ?? 0} label="Scheduled" tone="green" />
        <KpiCard icon={<Video className="w-5 h-5" />} value={counts.inProgress ?? 0} label="In Progress" tone="purple" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.completed ?? 0} label="Completed" tone="indigo" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={counts.cancelled ?? 0} label="Cancelled" tone="rose" />
      </div>

      <div className="ph-card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {["All", "Scheduled", "In Progress", "Completed", "Cancelled"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border transition ${
                tab === t ? "bg-[#0756D9] text-white border-[#0756D9] shadow-sm" : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, college or role..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D8E3F0] text-[11px] text-[#64748B] uppercase">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Candidate / Batch</th>
                <th className="py-2.5 px-3">College</th>
                <th className="py-2.5 px-3">Role / Round</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#64748B]">
                    No interviews found for the selected status or filters.
                  </td>
                </tr>
              ) : (
                filtered.map((i, idx) => (
                <tr key={i.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">{idx + 1}</td>
                  <td className="py-3 px-3 font-semibold text-[#14233B]">{i.student_name || "Shortlisted Batch"}</td>
                  <td className="py-3 px-3">{i.college_name}</td>
                  <td className="py-3 px-3">
                    <div className="font-medium">{i.role_title}</div>
                    <div className="text-[11px] text-slate-400">{i.round_title}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-[#DCEBFC]/60 text-[#0756D9] font-medium">{i.interview_type}</span>
                  </td>
                  <td className="py-3 px-3">
                    <div>{new Date(i.scheduled_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                    <div className="text-[11px] text-slate-400">{i.start_time} – {i.end_time}</div>
                  </td>
                  <td className="py-3 px-3"><StatusBadge status={i.mode} /></td>
                  <td className="py-3 px-3"><StatusBadge status={i.status} /></td>
                  <td className="py-3 px-3 text-right">
                    {i.meeting_id ? (
                      <Link
                        href={`/meeting/${i.meeting_id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#0756D9] text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Video className="w-3.5 h-3.5" /> Join
                      </Link>
                    ) : (
                      <button
                        onClick={async () => {
                          await apiFetch(`/company/interviews/${i.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "Completed" }),
                          });
                          toast("Marked completed");
                          load();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] font-semibold"
                      >
                        Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 2 Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 space-y-3">
          <div className="font-bold text-[#14233B]">Today&apos;s Interviews</div>
          {interviews.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#64748B]">
              No interviews scheduled for today.
            </div>
          ) : (
            interviews.slice(0, 3).map((i) => (
              <div key={i.id} className="p-3.5 rounded-xl border border-[#D8E3F0] flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-[#14233B]">
                    {i.student_name || i.round_title} – {i.role_title}
                  </div>
                  <div className="text-[#64748B] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5" /> {i.start_time} – {i.end_time}
                  </div>
                </div>
                {i.meeting_id && (
                  <Link href={`/meeting/${i.meeting_id}`} className="px-3.5 py-1.5 rounded-lg bg-[#0756D9] text-white font-semibold inline-flex items-center gap-1">
                    <Video className="w-3.5 h-3.5" /> Join
                  </Link>
                )}
              </div>
            ))
          )}
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
          <div className="font-bold text-[#14233B] mb-3">Interview Overview</div>
          <SvgDonutChart
            centerValue={counts.total ?? 0}
            centerLabel="Interviews"
            segments={[
              { label: "Scheduled", value: counts.scheduled ?? 0, color: "#10B981" },
              { label: "In Progress", value: counts.inProgress ?? 0, color: "#3B82F6" },
              { label: "Completed", value: counts.completed ?? 0, color: "#6366F1" },
              { label: "Cancelled", value: counts.cancelled ?? 0, color: "#EF4444" },
            ]}
          />
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule New Interview Round">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">College *</label>
            <select
              required
              value={form.collegeId}
              onChange={(e) => setForm({ ...form, collegeId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.college_name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Round Title *</label>
              <input required value={form.roundTitle} onChange={(e) => setForm({ ...form, roundTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Role *</label>
              <input required value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input type="date" required value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Time *</label>
              <input required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mode</label>
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white">
                <option value="Online">Online (Built-in Meeting Room)</option>
                <option value="Offline">Offline (Campus Venue)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Venue / Location</label>
              <input value={form.locationOrVenue} onChange={(e) => setForm({ ...form, locationOrVenue: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-[#D8E3F0] font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0756D9] text-white font-semibold">Create Interview</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
