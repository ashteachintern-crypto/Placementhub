"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Video,
  Calendar,
  Mail,
  CheckCircle2,
  XCircle,
  Plus,
  Settings,
  Search,
  Eye,
  Upload,
  Users,
  Info,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { UserRole } from "@/lib/auth-context";
import { KpiCard, Modal, PaginationBar, StatusBadge, SvgDonutChart, CollegeGateCard, useConfirm, useToast } from "@/components/ui";

export function MeetingsWorkspace({ role }: { role: UserRole }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({});
  const [settings, setSettings] = useState<any>({});
  const [connectedCollege, setConnectedCollege] = useState(true);
  const [latestJoinRequest, setLatestJoinRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [organizerFilter, setOrganizerFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detailMeeting, setDetailMeeting] = useState<any>(null);
  const [publishMeeting, setPublishMeeting] = useState<any>(null);
  const [publishDepts, setPublishDepts] = useState<string[]>(["All Departments"]);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [meetingType, setMeetingType] = useState("PPT");
  const [meetingDate, setMeetingDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedDepts, setSelectedDepts] = useState<string[]>(["All Departments"]);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [partnerColleges, setPartnerColleges] = useState<any[]>([]);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        meetings: any[];
        counts: any;
        settings: any;
        connectedCollege?: boolean;
        latestJoinRequest?: any;
      }>("/meetings");
      setMeetings(res.meetings || []);
      setCounts(res.counts || {});
      setSettings(res.settings || {});
      setConnectedCollege(res.connectedCollege !== false);
      setLatestJoinRequest(res.latestJoinRequest || null);
      if (role === "company") {
        const colRes = await apiFetch<{ colleges: any[] }>("/company/colleges");
        setPartnerColleges(colRes.colleges || []);
      }
    } catch (err: any) {
      toast(err.message || "Failed to load meetings", "error");
    } finally {
      setLoading(false);
    }
  }, [role, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const statusForRole = (m: any) => {
    if (role === "college") return m.college_status;
    if (role === "company") return m.company_status;
    return m.student_status;
  };

  const filtered = useMemo(() => {
    return meetings.filter((m) => {
      const st = statusForRole(m);
      if (tab !== "All") {
        if (role === "college" && tab === "Scheduled") {
          if (st !== "Scheduled" && st !== "Published") return false;
        } else if (st !== tab) {
          return false;
        }
      }
      if (
        search &&
        !`${m.title} ${m.organizer_name} ${m.audience_label}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (organizerFilter !== "All" && m.organizer_name !== organizerFilter) return false;
      if (typeFilter !== "All" && m.meeting_type !== typeFilter) return false;
      return true;
    });
  }, [meetings, tab, search, organizerFilter, typeFilter, role]);

  const pageSize = 5;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const uniqueOrganizers = Array.from(new Set(meetings.map((m) => m.organizer_name).filter(Boolean)));
  const uniqueTypes = Array.from(new Set(meetings.map((m) => m.meeting_type).filter(Boolean)));

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const targetColleges =
        role === "company"
          ? partnerColleges
              .filter((c) => selectedCollegeIds.includes(c.id))
              .map((c) => ({ collegeId: c.id, collegeName: c.college_name }))
          : [];

      await apiFetch("/meetings", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          meetingType,
          meetingDate,
          startTime,
          endTime,
          targetDepartments: selectedDepts,
          targetColleges,
          publishToStudents: publishImmediately,
        }),
      });
      toast("Meeting created successfully!");
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to create meeting", "error");
    }
  };

  const handlePublish = async () => {
    if (!publishMeeting) return;
    const ok = await confirm({
      title: "Publish Meeting to Students?",
      message: `Are you sure you want to publish "${publishMeeting.title}" to ${publishDepts.join(", ")} students?`,
      confirmText: "Yes, Publish",
      tone: "primary",
    });
    if (!ok) return;
    try {
      await apiFetch(`/meetings/${publishMeeting.id}/publish`, {
        method: "POST",
        body: JSON.stringify({ departments: publishDepts, published: true }),
      });
      toast("Meeting published to selected students!");
      setPublishMeeting(null);
      setDetailMeeting(null);
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to publish meeting", "error");
    }
  };

  const handleUnpublishMeeting = async (meetingItem: any) => {
    const ok = await confirm({
      title: "Unpublish Meeting?",
      message: `Are you sure you want to unpublish "${meetingItem.title}" from students?`,
      confirmText: "Yes, Unpublish",
      tone: "warning",
    });
    if (!ok) return;
    try {
      await apiFetch(`/meetings/${meetingItem.id}/publish`, {
        method: "POST",
        body: JSON.stringify({ published: false }),
      });
      toast("Meeting unpublished from students.");
      setDetailMeeting(null);
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to unpublish meeting", "error");
    }
  };

  const handleCancelOrComplete = async (id: number, status: "Completed" | "Cancelled") => {
    const ok = await confirm({
      title: status === "Cancelled" ? "Cancel Meeting?" : "Mark Meeting Completed?",
      message:
        status === "Cancelled"
          ? "Are you sure you want to cancel this meeting for all participants?"
          : "Are you sure you want to mark this meeting as Completed?",
      confirmText: status === "Cancelled" ? "Yes, Cancel Meeting" : "Yes, Mark Completed",
      tone: status === "Cancelled" ? "danger" : "primary",
    });
    if (!ok) return;
    try {
      await apiFetch(`/meetings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast(`Meeting marked as ${status}`);
      setDetailMeeting(null);
      loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/meetings/settings/update", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      toast("Meeting settings saved!");
      setSettingsOpen(false);
    } catch (err: any) {
      toast(err.message || "Failed to save settings", "error");
    }
  };

  const toggleDeptSelection = (dept: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => {
      if (dept === "All Departments") return ["All Departments"];
      const withoutAll = prev.filter((x) => x !== "All Departments");
      return withoutAll.includes(dept) ? withoutAll.filter((x) => x !== dept) : [...withoutAll, dept];
    });
  };

  const invitations = meetings.filter((m) => m.college_status === "Invitation");
  const upcomingCompany = meetings.filter((m) => m.company_status === "Upcoming");
  const nextStudentMeeting = meetings.find((m) => m.student_status === "Upcoming");

  const panelBreadcrumb =
    role === "college" ? "College Panel" : role === "company" ? "Company Panel" : "Student Panel";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">{panelBreadcrumb} / Meetings</div>
          <div className="flex items-center gap-2.5 mt-1">
            <Video className="w-6 h-6 text-[#0756D9]" />
            <h1 className="ph-page-title">Meetings</h1>
          </div>
          <p className="text-[14px] text-[#64748B] mt-1">
            {role === "college"
              ? "Manage meeting invitations from companies, host college meetings, and publish meetings to students."
              : role === "company"
              ? "Create, schedule and manage meetings with colleges, students and hiring teams."
              : "View and join meetings scheduled by your college or companies."}
          </p>
        </div>

        {role === "student" ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[#DCEBFC]/60 border border-[#D8E3F0] text-[13px] font-medium text-[#14233B]">
            <Info className="w-4 h-4 text-[#0756D9] shrink-0" />
            Students can join meetings. Only colleges and companies can host.
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setSettingsOpen(true)}
              className="ph-btn-secondary px-3.5 py-2"
            >
              <Settings className="w-4 h-4 text-[#0756D9]" /> Meeting Settings
            </button>
            <button
              onClick={() => setCreateOpen(true)}
              className="ph-btn-primary px-4 py-2"
            >
              <Plus className="w-4 h-4" /> Create Meeting
            </button>
          </div>
        )}
      </div>

      {/* Gate student meetings until college join request is accepted */}
      {role === "student" && !loading && !connectedCollege ? (
        <CollegeGateCard latestJoinRequest={latestJoinRequest} featureLabel="scheduled placement meetings" />
      ) : (
        <>
          {/* KPI Row */}
      {role === "college" && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <KpiCard icon={<Calendar className="w-5 h-5" />} value={counts.total ?? 0} label="Total Meetings" tone="blue" />
          <KpiCard icon={<Mail className="w-5 h-5" />} value={counts.invitations ?? 0} label="Invitations" tone="green" />
          <KpiCard icon={<Clock className="w-5 h-5" />} value={counts.scheduled ?? 0} label="Scheduled" tone="purple" />
          <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.completed ?? 0} label="Completed" tone="indigo" />
          <KpiCard icon={<XCircle className="w-5 h-5" />} value={counts.cancelled ?? 0} label="Cancelled" tone="rose" />
        </div>
      )}

      {role === "company" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard icon={<Calendar className="w-5 h-5" />} value={counts.total ?? 0} label="Total Meetings" tone="blue" />
          <KpiCard icon={<Video className="w-5 h-5" />} value={counts.upcoming ?? 0} label="Upcoming" tone="green" />
          <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.completed ?? 0} label="Completed" tone="indigo" />
          <KpiCard icon={<XCircle className="w-5 h-5" />} value={counts.cancelled ?? 0} label="Cancelled" tone="rose" />
        </div>
      )}

      {role === "student" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard icon={<Calendar className="w-5 h-5" />} value={counts.total ?? 0} label="Total Meetings" tone="blue" />
          <KpiCard icon={<Video className="w-5 h-5" />} value={counts.upcoming ?? 0} label="Upcoming" tone="green" />
          <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={counts.attended ?? 0} label="Attended" tone="indigo" />
          <KpiCard icon={<XCircle className="w-5 h-5" />} value={counts.missed ?? 0} label="Missed" tone="rose" />
        </div>
      )}

      {/* Main Card with Filter Tabs & Table */}
      <div className="ph-card p-5 space-y-4">
        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(role === "college"
            ? [
                { key: "All", label: `All Meetings (${counts.total ?? 0})` },
                { key: "Invitation", label: `Invitations (${counts.invitations ?? 0})` },
                { key: "Scheduled", label: `Scheduled (${counts.scheduled ?? 0})` },
                { key: "Completed", label: `Completed (${counts.completed ?? 0})` },
                { key: "Cancelled", label: `Cancelled (${counts.cancelled ?? 0})` },
              ]
            : role === "company"
            ? [
                { key: "All", label: `All Meetings (${counts.total ?? 0})` },
                { key: "Upcoming", label: `Upcoming (${counts.upcoming ?? 0})` },
                { key: "Completed", label: `Completed (${counts.completed ?? 0})` },
                { key: "Cancelled", label: `Cancelled (${counts.cancelled ?? 0})` },
              ]
            : [
                { key: "All", label: `All Meetings (${counts.total ?? 0})` },
                { key: "Upcoming", label: `Upcoming (${counts.upcoming ?? 0})` },
                { key: "Attended", label: `Attended (${counts.attended ?? 0})` },
                { key: "Missed", label: `Missed (${counts.missed ?? 0})` },
              ]
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border transition ${
                tab === t.key
                  ? "bg-[#0756D9] text-white border-[#0756D9] shadow-sm"
                  : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EAF3FF]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by meeting title, company or host..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <select
            value={organizerFilter}
            onChange={(e) => {
              setOrganizerFilter(e.target.value);
              setPage(1);
            }}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
          >
            <option value="All">All Organizers</option>
            {uniqueOrganizers.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
          >
            <option value="All">All Types</option>
            {uniqueTypes.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setTab("All");
              setSearch("");
              setOrganizerFilter("All");
              setTypeFilter("All");
              setPage(1);
            }}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Reset Filters
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Meeting Title</th>
                <th className="py-3 px-3">{role === "company" ? "College(s)" : "Organizer"}</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3">{role === "company" ? "Participants" : role === "college" ? "Audience" : "Host"}</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading meetings...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No meetings matched your current filters.
                  </td>
                </tr>
              ) : (
                paginated.map((m, idx) => {
                  const st = statusForRole(m);
                  const targetCols = Array.isArray(m.target_colleges) ? m.target_colleges : [];
                  const collegeDisplay =
                    targetCols.length > 1
                      ? `Multiple Colleges (${targetCols.length})`
                      : targetCols[0]?.collegeName || "Partner Colleges";

                  return (
                    <tr key={m.id} className="hover:bg-[#EAF3FF]/50 transition">
                      <td className="py-3.5 px-3 text-[#64748B] font-medium">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="py-3.5 px-3 font-semibold text-[#14233B]">{m.title}</td>
                      <td className="py-3.5 px-3 text-[#14233B]">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-[6px] bg-[#082F63] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {(role === "company" ? collegeDisplay : m.organizer_name || "P").slice(0, 1)}
                          </span>
                          <span className="truncate max-w-[180px]">
                            {role === "company" ? collegeDisplay : m.organizer_name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#0756D9] border border-[#BFD7F8] text-[12px] font-medium">
                          {m.meeting_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#14233B]">
                        <div>{new Date(m.meeting_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                        <div className="text-[12px] text-[#64748B]">
                          {m.start_time} – {m.end_time}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[#14233B]">
                        {role === "company"
                          ? `${m.participant_count || 0}`
                          : role === "college"
                          ? m.audience_label
                          : m.organizer_role === "college"
                          ? "College"
                          : "Company"}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge status={st} />
                        {role === "college" && st !== "Completed" && st !== "Cancelled" && (
                          <div
                            className={`text-[11px] font-semibold mt-1 ${
                              m.published_to_students ? "text-emerald-700" : "text-[#64748B]"
                            }`}
                          >
                            {m.published_to_students ? "• Published to Students" : "• Not Published"}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                          {role === "college" && st !== "Completed" && st !== "Cancelled" && (
                            m.published_to_students ? (
                              <button
                                type="button"
                                onClick={() => handleUnpublishMeeting(m)}
                                className="px-3 py-1.5 rounded-[8px] border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[13px] font-semibold inline-flex items-center gap-1"
                              >
                                Unpublish
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPublishMeeting(m);
                                  setPublishDepts(m.target_departments || ["All Departments"]);
                                }}
                                className="px-3 py-1.5 rounded-[8px] bg-[#0756D9] hover:bg-[#0649BA] text-white text-[13px] font-semibold inline-flex items-center gap-1"
                              >
                                <Upload className="w-3.5 h-3.5" /> Publish
                              </button>
                            )
                          )}
                          {((role === "college" && (st === "Scheduled" || st === "Published")) ||
                            (role === "company" && st === "Upcoming") ||
                            (role === "student" && st === "Upcoming")) && (
                            <Link
                              href={`/meeting/${m.id}`}
                              className="px-3 py-1.5 rounded-[8px] bg-[#0756D9] hover:bg-[#0649BA] text-white text-[13px] font-semibold inline-flex items-center gap-1"
                            >
                              <Video className="w-3.5 h-3.5" /> Join
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailMeeting(m)}
                            className="px-3 py-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#EAF3FF] text-[#14233B] text-[13px] font-semibold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#0756D9]" /> View Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          label="meetings"
        />
      </div>

      {/* Bottom Cards per Role Screenshots */}
      {role === "college" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="flex items-center gap-2 font-bold text-[#14233B] mb-4">
              <Mail className="w-4 h-4 text-[#0756D9]" />
              Pending Invitations ({invitations.length})
            </div>
            <div className="space-y-3">
              {invitations.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">All invitations have been published or handled.</p>
              ) : (
                invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#D8E3F0]/80 bg-slate-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {inv.organizer_name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#14233B]">{inv.title}</div>
                        <div className="text-xs text-[#64748B]">{inv.organizer_name}</div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-600">
                      <div>{new Date(inv.meeting_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                      <div className="text-[11px] text-slate-400">{inv.start_time} – {inv.end_time}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDetailMeeting(inv)}
                        className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        onClick={() => {
                          setPublishMeeting(inv);
                          setPublishDepts(inv.target_departments || ["All Departments"]);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" /> Publish
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-[#14233B]">
              <Info className="w-4 h-4 text-[#0756D9]" /> Meeting Actions &amp; Info
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <Calendar className="w-4 h-4" />
                </span>
                <div>
                  <span className="font-semibold text-[#14233B]">Create Meeting:</span>{" "}
                  <span className="text-slate-600">Host a meeting and invite companies/students.</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9]">
                  <Upload className="w-4 h-4" />
                </span>
                <div>
                  <span className="font-semibold text-[#14233B]">Publish to Students:</span>{" "}
                  <span className="text-slate-600">Make a company meeting visible to selected students and departments.</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <span className="font-semibold text-[#14233B]">Manage Participants:</span>{" "}
                  <span className="text-slate-600">View invited colleges, departments and student attendance.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {role === "company" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="flex items-center gap-2 font-bold text-[#14233B] mb-4">
              <Calendar className="w-4 h-4 text-[#0756D9]" />
              Upcoming Meetings (Next 7 Days)
            </div>
            <div className="space-y-3">
              {upcomingCompany.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#64748B]">
                  No upcoming meetings scheduled in the next 7 days.
                </div>
              ) : (
                upcomingCompany.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#D8E3F0]/80 bg-slate-50/50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#14233B]">{m.title}</div>
                      <div className="text-xs text-[#64748B]">
                        {m.target_colleges?.[0]?.collegeName || "Partner Colleges"} •{" "}
                        {new Date(m.meeting_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} •{" "}
                        {m.start_time}
                      </div>
                    </div>
                    <Link
                      href={`/meeting/${m.id}`}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Video className="w-3.5 h-3.5" /> Join
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="font-bold text-[#14233B] mb-4">Meeting Analytics</div>
            <SvgDonutChart
              centerValue={counts.total ?? 0}
              centerLabel="Meetings"
              segments={[
                { label: "Upcoming", value: counts.upcoming ?? 0, color: "#10B981" },
                { label: "Completed", value: counts.completed ?? 0, color: "#3B82F6" },
                { label: "Cancelled", value: counts.cancelled ?? 0, color: "#EF4444" },
              ]}
            />
          </div>
        </div>
      )}

      {role === "student" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="flex items-center gap-2 font-bold text-[#14233B] mb-4">
              <Calendar className="w-4 h-4 text-[#0756D9]" /> Next Meeting
            </div>
            {nextStudentMeeting ? (
              <div className="p-4 rounded-xl border border-[#D8E3F0] bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[#14233B]">{nextStudentMeeting.title}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{nextStudentMeeting.organizer_name}</div>
                  <div className="text-xs text-slate-600 mt-2">
                    {new Date(nextStudentMeeting.meeting_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} • {nextStudentMeeting.start_time} – {nextStudentMeeting.end_time}
                  </div>
                </div>
                <Link
                  href={`/meeting/${nextStudentMeeting.id}`}
                  className="px-4 py-2 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Video className="w-4 h-4" /> Join Meeting
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No upcoming published meetings right now.</p>
            )}
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="font-bold text-[#14233B] mb-3">Meeting Guidelines</div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0756D9] shrink-0" /> Join 5 minutes before the scheduled time.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0756D9] shrink-0" /> Keep your microphone muted during the session.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0756D9] shrink-0" /> Use the chat to ask questions.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0756D9] shrink-0" /> Be professional and maintain decorum.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Create Meeting Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Meeting"
        subtitle="Host a built-in meeting for colleges, departments, or students."
      >
        <form onSubmit={handleCreateMeeting} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Pre-Placement Talk (PPT)"
              className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting Type</label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm bg-white"
              >
                <option>PPT</option>
                <option>Briefing</option>
                <option>Discussion</option>
                <option>Interview</option>
                <option>Training</option>
                <option>Webinar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time *</label>
              <input
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Time *</label>
              <input
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
              />
            </div>
          </div>

          {role === "company" && partnerColleges.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Invite College(s)</label>
              <div className="flex flex-wrap gap-2">
                {partnerColleges.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setSelectedCollegeIds((prev) =>
                        prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                      )
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                      selectedCollegeIds.includes(c.id)
                        ? "bg-[#0756D9] text-white border-[#0756D9]"
                        : "bg-white text-slate-700 border-[#D8E3F0]"
                    }`}
                  >
                    {c.college_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Departments / Audience</label>
            <div className="flex flex-wrap gap-2">
              {["All Departments", "CSE", "IT", "ECE", "ME", "CE", "Finance"].map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => toggleDeptSelection(dept, setSelectedDepts)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                    selectedDepts.includes(dept)
                      ? "bg-[#0756D9] text-white border-[#0756D9]"
                      : "bg-white text-slate-700 border-[#D8E3F0]"
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Agenda / Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Meeting notes or instructions..."
              className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
            />
          </div>

          {role === "college" && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="rounded border-slate-300 text-[#0756D9]"
              />
              Publish to students immediately
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0756D9] text-white text-xs font-semibold">
              Create Meeting
            </button>
          </div>
        </form>
      </Modal>

      {/* Publish to Students Modal (College) */}
      <Modal
        open={Boolean(publishMeeting)}
        onClose={() => setPublishMeeting(null)}
        title="View & Publish Meeting to Students"
        subtitle={publishMeeting ? `${publishMeeting.title} • Hosted by ${publishMeeting.organizer_name}` : ""}
        footer={
          <>
            <button
              onClick={() => setPublishMeeting(null)}
              className="px-4 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              onClick={handlePublish}
              className="px-4 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold"
            >
              Publish to Selected Students
            </button>
          </>
        }
      >
        {publishMeeting && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-[#D8E3F0] text-xs space-y-1">
              <div><strong>Organizer:</strong> {publishMeeting.organizer_name}</div>
              <div><strong>Date &amp; Time:</strong> {new Date(publishMeeting.meeting_date).toLocaleDateString("en-GB")} • {publishMeeting.start_time} – {publishMeeting.end_time}</div>
              <div><strong>Description:</strong> {publishMeeting.description || "Company placement meeting."}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Select Departments to Notify &amp; Publish</label>
              <div className="flex flex-wrap gap-2">
                {["All Departments", "CSE", "IT", "ECE", "ME", "CE", "Finance"].map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => toggleDeptSelection(dept, setPublishDepts)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      publishDepts.includes(dept)
                        ? "bg-[#0756D9] text-white border-[#0756D9]"
                        : "bg-white text-slate-700 border-[#D8E3F0]"
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Meeting Details / Manage Modal */}
      <Modal
        open={Boolean(detailMeeting)}
        onClose={() => setDetailMeeting(null)}
        title={detailMeeting?.title || "Meeting Details"}
        subtitle={detailMeeting ? `Organized by ${detailMeeting.organizer_name}` : ""}
        footer={
          detailMeeting && (
            <>
              {role === "college" &&
                statusForRole(detailMeeting) !== "Completed" &&
                statusForRole(detailMeeting) !== "Cancelled" &&
                (detailMeeting.published_to_students ? (
                  <button
                    type="button"
                    onClick={() => handleUnpublishMeeting(detailMeeting)}
                    className="px-3.5 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                  >
                    Unpublish
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const mItem = detailMeeting;
                      setDetailMeeting(null);
                      setPublishMeeting(mItem);
                      setPublishDepts(mItem.target_departments || ["All Departments"]);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0756D9] text-white text-xs font-semibold hover:bg-[#0649BA] inline-flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" /> Publish
                  </button>
                ))}
              {role !== "student" && statusForRole(detailMeeting) !== "Completed" && statusForRole(detailMeeting) !== "Cancelled" && (
                <>
                  <button
                    onClick={() => handleCancelOrComplete(detailMeeting.id, "Cancelled")}
                    className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                  >
                    Cancel Meeting
                  </button>
                  <button
                    onClick={() => handleCancelOrComplete(detailMeeting.id, "Completed")}
                    className="px-3.5 py-2 rounded-lg border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                  >
                    Mark Completed
                  </button>
                </>
              )}
              <Link
                href={`/meeting/${detailMeeting.id}`}
                className="px-4 py-2 rounded-lg bg-[#0756D9] text-white text-xs font-semibold"
              >
                Open Meeting Room
              </Link>
            </>
          )
        }
      >
        {detailMeeting && (
          <div className="space-y-3 text-xs text-slate-700">
            <div><strong>Type:</strong> {detailMeeting.meeting_type}</div>
            <div><strong>Date:</strong> {new Date(detailMeeting.meeting_date).toLocaleDateString("en-GB")}</div>
            <div><strong>Time:</strong> {detailMeeting.start_time} – {detailMeeting.end_time}</div>
            <div><strong>Audience:</strong> {detailMeeting.audience_label}</div>
            <div><strong>Published to Students:</strong> {detailMeeting.published_to_students ? "Yes" : "No"}</div>
            <div><strong>Description:</strong> {detailMeeting.description || "No additional agenda provided."}</div>
          </div>
        )}
      </Modal>

      {/* Meeting Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Meeting Settings"
        subtitle="Configure default behavior for hosted meetings."
      >
        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
          <label className="flex items-center justify-between p-3 rounded-xl border border-[#D8E3F0]">
            <span className="font-medium text-slate-800">Send automatic meeting reminders</span>
            <input
              type="checkbox"
              checked={Boolean(settings.autoReminder ?? settings.autoPublishNotifications ?? true)}
              onChange={(e) => setSettings({ ...settings, autoReminder: e.target.checked, autoPublishNotifications: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-xl border border-[#D8E3F0]">
            <span className="font-medium text-slate-800">Allow chat questions from students</span>
            <input
              type="checkbox"
              checked={Boolean(settings.allowStudentQuestions ?? true)}
              onChange={(e) => setSettings({ ...settings, allowStudentQuestions: e.target.checked })}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#D8E3F0] font-semibold text-slate-600"
            >
              Close
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0756D9] text-white font-semibold">
              Save Settings
            </button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
