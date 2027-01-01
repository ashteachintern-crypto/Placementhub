"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Pencil,
  Plus,
  Users,
  UserPlus,
  CheckCircle2,
  XCircle,
  Layers,
  BarChart3,
  Info,
  MoreVertical,
  ArrowRight,
  Clock,
  Calendar,
  Flag,
  Upload,
  Search,
  RotateCcw,
  Check,
  ChevronDown,
  Pause,
  Eye,
  Bookmark,
  Send,
  Video,
  Download,
  Trash2,
  Mail,
  MapPin,
  CalendarClock,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportRowsToCsv, useConfirm, useToast } from "@/components/ui";
import {
  EditDriveModal,
  RoundFormModal,
  UploadResultsModal,
  ManageRoundCandidatesModal,
  EditDecisionsModal,
  CandidateQuickPreviewModal,
  PublishRoundConfirmModal,
} from "@/components/company/InterviewPipelineModals";

function RoundStatusBadge({ status }: { status: string }) {
  if (status === "Completed") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-[12px] font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
      </span>
    );
  }
  if (status === "In Progress") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCEBFC] border border-[#BFD7F8] text-[#0756D9] text-[12px] font-semibold">
        <Clock className="w-3.5 h-3.5" /> In Progress
      </span>
    );
  }
  if (status === "Upcoming") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] border border-[#D8E3F0] text-[#14233B] text-[12px] font-semibold">
        <Calendar className="w-3.5 h-3.5 text-[#0756D9]" /> Upcoming
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-[#D8E3F0] text-[#64748B] text-[12px] font-semibold">
      <Flag className="w-3.5 h-3.5" /> {status || "Pending"}
    </span>
  );
}

function CandidateStatusBadge({ status }: { status: string }) {
  if (status === "Shortlisted") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#0756D9] text-[12px] font-semibold">
        Shortlisted
      </span>
    );
  }
  if (status === "Selected") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-[12px] font-semibold">
        Selected
      </span>
    );
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-[#DC2626] text-[12px] font-semibold">
        Rejected
      </span>
    );
  }
  if (status === "On Hold") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[12px] font-semibold">
        On Hold
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FEF3C7]/70 border border-amber-200 text-[#B45309] text-[12px] font-semibold">
      In Review
    </span>
  );
}

const AVATAR_TONES = [
  "bg-[#DCEBFC] text-[#0756D9]",
  "bg-indigo-100 text-indigo-700",
  "bg-purple-100 text-purple-700",
  "bg-emerald-100 text-[#16A34A]",
  "bg-amber-100 text-amber-700",
];

export default function CompanyInterviewsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [drives, setDrives] = useState<any[]>([]);
  const [activeDrive, setActiveDrive] = useState<any>(null);
  const [rounds, setRounds] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [poolCandidates, setPoolCandidates] = useState<any[]>([]);
  const [collegesCount, setCollegesCount] = useState(0);

  const [selectedDriveId, setSelectedDriveId] = useState<number | null>(null);
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(null);
  const [focusedStudentId, setFocusedStudentId] = useState<number | null>(null);
  const [mainTab, setMainTab] = useState<"pipeline" | "candidates" | "results" | "details">("pipeline");

  // Filters inside Round Candidates card
  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Dropdown menus
  const [openRoundMenuId, setOpenRoundMenuId] = useState<number | null>(null);
  const [openRejectMenuStudentId, setOpenRejectMenuStudentId] = useState<number | null>(null);
  const [openRowActionMenuStudentId, setOpenRowActionMenuStudentId] = useState<number | null>(null);
  const [openBulkMoveMenu, setOpenBulkMoveMenu] = useState(false);

  // Modals
  const [driveModalMode, setDriveModalMode] = useState<"edit" | "create" | null>(null);
  const [roundModalState, setRoundModalState] = useState<{ open: boolean; round: any | null }>({
    open: false,
    round: null,
  });
  const [uploadOpen, setUploadOpen] = useState(false);
  const [manageCandidatesOpen, setManageCandidatesOpen] = useState(false);
  const [editDecisionTargets, setEditDecisionTargets] = useState<any[]>([]);
  const [previewCandidate, setPreviewCandidate] = useState<any | null>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const roundSectionRef = useRef<HTMLDivElement | null>(null);
  const initialQueryStudentRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const sid = sp.get("studentId") || sp.get("candidateId");
      if (sid && Number.isFinite(Number(sid))) {
        initialQueryStudentRef.current = Number(sid);
        setFocusedStudentId(Number(sid));
      }
    }
  }, []);

  const loadPipeline = useCallback(
    async (overrideDriveId?: number | null) => {
      try {
        const params = new URLSearchParams();
        const targetDriveId = overrideDriveId !== undefined ? overrideDriveId : selectedDriveId;
        if (targetDriveId) params.set("driveId", String(targetDriveId));
        if (initialQueryStudentRef.current) {
          params.set("studentId", String(initialQueryStudentRef.current));
        }

        const qs = params.toString();
        const res = await apiFetch<any>(`/company/interview-pipeline${qs ? `?${qs}` : ""}`);
        setDrives(res.drives || []);
        setActiveDrive(res.activeDrive || null);
        setRounds(res.rounds || []);
        setEntries(res.entries || []);
        setPoolCandidates(res.poolCandidates || []);
        setCollegesCount(res.collegesCount ?? 0);

        if (res.activeDrive?.id) {
          setSelectedDriveId(res.activeDrive.id);
        }

        if (res.focusedRoundId && initialQueryStudentRef.current) {
          setSelectedRoundId(res.focusedRoundId);
          initialQueryStudentRef.current = null;
        } else {
          setSelectedRoundId((prev) => {
            const exists = (res.rounds || []).some((r: any) => r.id === prev);
            if (exists && prev) return prev;
            const inProg = (res.rounds || []).find((r: any) => r.status === "In Progress");
            return inProg?.id || res.rounds?.[0]?.id || null;
          });
        }
      } catch (err: any) {
        toast(err.message || "Failed to load Interview Management", "error");
      } finally {
        setLoading(false);
      }
    },
    [selectedDriveId, toast]
  );

  useEffect(() => {
    loadPipeline();
  }, [loadPipeline]);

  const activeRound = useMemo(
    () => rounds.find((r) => r.id === selectedRoundId) || rounds[0] || null,
    [rounds, selectedRoundId]
  );

  const activeRoundIdx = useMemo(
    () => rounds.findIndex((r) => r.id === activeRound?.id),
    [rounds, activeRound]
  );
  const nextRound = activeRoundIdx >= 0 && activeRoundIdx < rounds.length - 1 ? rounds[activeRoundIdx + 1] : null;

  // Round-specific entries + stats
  const entriesByRound = useMemo(() => {
    const map = new Map<number, any[]>();
    for (const r of rounds) map.set(r.id, []);
    for (const e of entries) {
      const arr = map.get(e.round_id) || [];
      arr.push(e);
      map.set(e.round_id, arr);
    }
    return map;
  }, [rounds, entries]);

  const currentRoundEntries = useMemo(
    () => (activeRound ? entriesByRound.get(activeRound.id) || [] : []),
    [entriesByRound, activeRound]
  );

  // Top Drive KPI counts across all rounds (deduplicated per student based on latest progression)
  const driveSummary = useMemo(() => {
    const latestPerStudent = new Map<number, any>();
    for (const e of entries) {
      latestPerStudent.set(e.id, e);
    }
    const uniqueStudents = Array.from(latestPerStudent.values());
    const shortlistedCount = uniqueStudents.filter(
      (s) => s.round_status === "Shortlisted" || s.round_status === "In Review"
    ).length;
    const selectedCount = uniqueStudents.filter((s) => s.round_status === "Selected").length;
    const rejectedCount = uniqueStudents.filter((s) => s.round_status === "Rejected").length;

    return {
      shortlisted: shortlistedCount,
      inCurrentRound: currentRoundEntries.length,
      selected: selectedCount,
      rejected: rejectedCount,
      uniqueStudents,
    };
  }, [entries, currentRoundEntries]);

  // Mini KPIs for Current Round
  const roundCounts = useMemo(() => {
    return {
      total: currentRoundEntries.length,
      shortlisted: currentRoundEntries.filter((e) => e.round_status === "Shortlisted").length,
      selected: currentRoundEntries.filter((e) => e.round_status === "Selected").length,
      rejected: currentRoundEntries.filter((e) => e.round_status === "Rejected").length,
      onHold: currentRoundEntries.filter((e) => e.round_status === "On Hold").length,
    };
  }, [currentRoundEntries]);

  const uniqueColleges = useMemo(
    () => Array.from(new Set(currentRoundEntries.map((e) => e.college_name).filter(Boolean))),
    [currentRoundEntries]
  );
  const uniqueDepts = useMemo(
    () => Array.from(new Set(currentRoundEntries.map((e) => e.department_code).filter(Boolean))),
    [currentRoundEntries]
  );

  const filteredRoundEntries = useMemo(() => {
    return currentRoundEntries.filter((c) => {
      if (collegeFilter !== "All" && c.college_name !== collegeFilter) return false;
      if (deptFilter !== "All" && c.department_code !== deptFilter) return false;
      if (statusFilter !== "All" && c.round_status !== statusFilter) return false;
      if (
        search &&
        !`${c.full_name} ${c.enrollment_no} ${c.college_name} ${c.department_code}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [currentRoundEntries, collegeFilter, deptFilter, statusFilter, search]);

  const allFilteredSelected =
    filteredRoundEntries.length > 0 && filteredRoundEntries.every((c) => selectedIds.includes(c.id));

  const toggleSelectAll = () => {
    const ids = filteredRoundEntries.map((c) => c.id);
    setSelectedIds(allFilteredSelected ? [] : ids);
  };

  // Clear selection when switching rounds
  useEffect(() => {
    setSelectedIds([]);
  }, [activeRound?.id]);

  // Actions
  const handleSaveDrive = async (payload: {
    title: string;
    roleTitle: string;
    batchYear: string;
    packageCtc: string;
    location: string;
    description: string;
  }) => {
    setBusy(true);
    try {
      if (driveModalMode === "create") {
        const res = await apiFetch<{ drive: any }>("/company/interview-pipeline/drives", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast("Created new interview pipeline!");
        setDriveModalMode(null);
        await loadPipeline(res.drive.id);
      } else if (activeDrive) {
        await apiFetch(`/company/interview-pipeline/drives/${activeDrive.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast("Interview drive details updated.");
        setDriveModalMode(null);
        await loadPipeline();
      }
    } catch (err: any) {
      toast(err.message || "Failed to save interview drive", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRound = async (payload: any) => {
    if (!activeDrive) return;
    setBusy(true);
    try {
      if (roundModalState.round) {
        await apiFetch(`/company/interview-pipeline/rounds/${roundModalState.round.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast(`Updated "${payload.title}"!`);
      } else {
        const res = await apiFetch<{ round: any }>("/company/interview-pipeline/rounds", {
          method: "POST",
          body: JSON.stringify({ ...payload, driveId: activeDrive.id }),
        });
        toast(`Added round "${payload.title}"!`);
        if (res.round?.id) setSelectedRoundId(res.round.id);
      }
      setRoundModalState({ open: false, round: null });
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to save round", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickRoundStatus = async (round: any, status: string) => {
    setBusy(true);
    try {
      await apiFetch(`/company/interview-pipeline/rounds/${round.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast(`${round.title} marked as ${status}.`);
      setOpenRoundMenuId(null);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to update round", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRound = async (round: any) => {
    if (rounds.length <= 1) {
      toast("At least one round must remain in the interview pipeline.", "info");
      return;
    }
    const ok = await confirm({
      title: "Delete Interview Round?",
      message: `Are you sure you want to delete "${round.title}" and remove its round progress?`,
      confirmText: "Yes, Delete Round",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await apiFetch(`/company/interview-pipeline/rounds/${round.id}`, {
        method: "DELETE",
      });
      toast(`Removed round "${round.title}".`);
      setOpenRoundMenuId(null);
      if (selectedRoundId === round.id) {
        const remaining = rounds.find((r) => r.id !== round.id);
        setSelectedRoundId(remaining?.id || null);
      }
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to delete round", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (
    studentIds: number[],
    action: "Select" | "Next Round" | "Reject" | "Hold" | "In Review" | "Update",
    opts?: { targetRoundId?: number; marks?: string; remarks?: string; roundId?: number }
  ) => {
    const rId = opts?.roundId || activeRound?.id;
    if (!rId) return;
    if (studentIds.length === 0) {
      toast("Select at least one candidate first.", "info");
      return;
    }
    if (action === "Next Round" && !opts?.targetRoundId && !nextRound) {
      toast("You are on the last round. Add another round first using '+ Add Next Round'.", "info");
      setRoundModalState({ open: true, round: null });
      return;
    }
    if (action === "Select" || action === "Reject") {
      const ok = await confirm({
        title: action === "Select" ? "Confirm Final Selection?" : "Confirm Candidate Rejection?",
        message: `Are you sure you want to mark ${studentIds.length} candidate(s) as ${
          action === "Select" ? "Selected (Final)" : "Rejected"
        }?`,
        confirmText: action === "Select" ? "Yes, Select" : "Yes, Reject",
        tone: action === "Select" ? "primary" : "danger",
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<any>(`/company/interview-pipeline/rounds/${rId}/decision`, {
        method: "POST",
        body: JSON.stringify({
          studentIds,
          action,
          targetRoundId: opts?.targetRoundId,
          marks: opts?.marks,
          remarks: opts?.remarks,
        }),
      });
      toast(
        action === "Next Round"
          ? `Moved ${studentIds.length} candidate(s) to ${res.movedToRound}!`
          : action === "Update"
          ? "Updated candidate marks / details."
          : `Updated ${studentIds.length} candidate(s) to ${action}.`
      );
      setOpenRejectMenuStudentId(null);
      setOpenRowActionMenuStudentId(null);
      setOpenBulkMoveMenu(false);
      setEditDecisionTargets([]);
      setSelectedIds([]);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to apply decision", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCandidatesList = async (addIds: number[], removeIds: number[]) => {
    if (!activeRound) return;
    setBusy(true);
    try {
      await apiFetch(`/company/interview-pipeline/rounds/${activeRound.id}/candidates`, {
        method: "POST",
        body: JSON.stringify({ addStudentIds: addIds, removeStudentIds: removeIds }),
      });
      toast("Updated round candidate list!");
      setManageCandidatesOpen(false);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to update candidates", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleBulkUpload = async (rows: Array<{ identifier: string; marks?: string; status?: string }>) => {
    if (!activeRound) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ updatedCount: number; unmatched: string[] }>(
        `/company/interview-pipeline/rounds/${activeRound.id}/bulk-upload`,
        {
          method: "POST",
          body: JSON.stringify({ rows }),
        }
      );
      toast(
        `Updated ${res.updatedCount} candidate(s).` +
          (res.unmatched?.length ? ` (${res.unmatched.length} roll no./name not matched)` : "")
      );
      setUploadOpen(false);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to upload results", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!activeRound) return;
    setBusy(true);
    try {
      await apiFetch(`/company/interview-pipeline/rounds/${activeRound.id}/draft`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      toast(`Saved ${activeRound.title} round decisions as draft.`);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to save draft", "error");
    } finally {
      setBusy(false);
    }
  };

  const handlePublishRound = async () => {
    if (!activeRound) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ publishedCount: number }>(
        `/company/interview-pipeline/rounds/${activeRound.id}/publish`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );
      toast(`Published ${res.publishedCount || 0} candidate result(s) for ${activeRound.title}!`);
      setPublishConfirmOpen(false);
      await loadPipeline();
    } catch (err: any) {
      toast(err.message || "Failed to publish round results", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleMessageCandidate = async (candidate: any) => {
    if (!candidate?.user_id) {
      router.push("/company/messenger");
      return;
    }
    try {
      const res = await apiFetch<{ conversationId: number }>("/messenger/conversations", {
        method: "POST",
        body: JSON.stringify({ participantUserIds: [candidate.user_id], isGroup: false }),
      });
      router.push(`/company/messenger?conversationId=${res.conversationId}`);
    } catch (err: any) {
      toast(err.message || "Failed to open Messenger", "error");
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-[#64748B]">
        Loading Interview Management pipeline...
      </div>
    );
  }

  return (
    <div
      className="space-y-5"
      onClick={() => {
        if (openRoundMenuId !== null) setOpenRoundMenuId(null);
        if (openRejectMenuStudentId !== null) setOpenRejectMenuStudentId(null);
        if (openRowActionMenuStudentId !== null) setOpenRowActionMenuStudentId(null);
        if (openBulkMoveMenu) setOpenBulkMoveMenu(false);
      }}
    >
      {/* Breadcrumb & Drive Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="ph-breadcrumb flex flex-wrap items-center gap-1.5">
          <span>Interview Management</span>
          <span>&gt;</span>
          <span>{activeDrive?.title || "Company"}</span>
          <span>&gt;</span>
          <span className="text-[#14233B] font-semibold">
            {activeDrive?.role_title || "Interview Drive"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {drives.length > 1 && (
            <select
              value={activeDrive?.id || ""}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedDriveId(id);
                loadPipeline(id);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] bg-white text-xs font-semibold text-[#14233B]"
            >
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.role_title} ({d.batch_year})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setDriveModalMode("create")}
            className="text-xs font-semibold text-[#0756D9] hover:underline inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> New Drive
          </button>
        </div>
      </div>

      {/* Header Row matching Reference Screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[12px] bg-[#082F63] text-white font-bold text-xl sm:text-2xl flex items-center justify-center shrink-0 shadow-sm">
            {(activeDrive?.title || "C")[0].toUpperCase()}
          </div>
          <div>
            <h1 className="text-[22px] sm:text-[26px] font-bold text-[#14233B] leading-tight">
              {activeDrive?.title || "Company Interview Pipeline"}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#64748B] mt-0.5 font-medium">
              <span className="text-[#14233B] font-semibold">
                {activeDrive?.role_title || "Campus Interview Drive"}
              </span>
              <span className="text-[#D8E3F0]">|</span>
              <span>{activeDrive?.batch_year || "2026 Batch"}</span>
              <span className="text-[#D8E3F0]">|</span>
              <span>
                {collegesCount} {collegesCount === 1 ? "College" : "Colleges"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDriveModalMode("edit")}
            className="ph-btn-secondary px-4 py-2 text-[13px]"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit Interview
          </button>
          <button
            type="button"
            onClick={() => setRoundModalState({ open: true, round: null })}
            className="ph-btn-primary px-4 py-2 text-[13px]"
          >
            <Plus className="w-4 h-4" /> Add Round
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[10px] bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
              {driveSummary.shortlisted}
            </div>
            <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
              Shortlisted
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[10px] bg-emerald-50 text-[#16A34A] flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
              {driveSummary.inCurrentRound}
            </div>
            <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
              In Current Round
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[10px] bg-emerald-50 text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
              {driveSummary.selected}
            </div>
            <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
              Selected
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[10px] bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
              {driveSummary.rejected}
            </div>
            <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
              Rejected
            </div>
          </div>
        </div>
      </div>

      {/* 4 Sub-Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { key: "pipeline", label: "Interview Pipeline", icon: <Layers className="w-4 h-4" /> },
          { key: "candidates", label: "All Candidates", icon: <Users className="w-4 h-4" /> },
          { key: "results", label: "Round Results", icon: <BarChart3 className="w-4 h-4" /> },
          { key: "details", label: "Interview Details", icon: <Info className="w-4 h-4" /> },
        ].map((t) => {
          const active = mainTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setMainTab(t.key as any)}
              className={`px-3.5 py-2.5 rounded-[10px] text-[13px] font-semibold border transition inline-flex items-center justify-center gap-2 ${
                active
                  ? "bg-[#0756D9] text-white border-[#0756D9] shadow-sm"
                  : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EDF4FD]"
              }`}
            >
              <span className={active ? "text-white" : "text-[#0756D9]"}>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================
          TAB 1: INTERVIEW PIPELINE (Horizontal Rounds + Round Candidates)
      ================================================================ */}
      {mainTab === "pipeline" && (
        <div className="space-y-5">
          {/* Horizontal Pipeline Strip matching Reference Image */}
          <div className="flex items-stretch gap-2 overflow-x-auto pb-1.5">
            {rounds.map((r, idx) => {
              const isSelected = activeRound?.id === r.id;
              const rEntries = entriesByRound.get(r.id) || [];
              const qualifiedCount = rEntries.filter(
                (e) => e.round_status === "Shortlisted" || e.round_status === "Selected"
              ).length;
              const pct =
                rEntries.length > 0 ? ((qualifiedCount / rEntries.length) * 100).toFixed(1) : "0";

              return (
                <React.Fragment key={r.id}>
                  <div
                    onClick={() => setSelectedRoundId(r.id)}
                    className={`relative min-w-[215px] flex-1 rounded-[14px] bg-white p-4 cursor-pointer transition flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? "border-2 border-[#0756D9] shadow-sm bg-[#F8FBFF]"
                        : "border border-[#D8E3F0] hover:border-[#BFD7F8] shadow-card"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#0756D9] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-[15px] text-[#14233B] leading-tight">
                          {r.title}
                        </span>
                      </div>

                      <div
                        className="relative shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRoundMenuId(openRoundMenuId === r.id ? null : r.id)
                          }
                          aria-label={`Round options for ${r.title}`}
                          className="p-1 rounded-lg hover:bg-[#EDF4FD] text-[#64748B]"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {openRoundMenuId === r.id && (
                          <div className="absolute right-0 top-7 z-30 w-44 rounded-[12px] bg-white border border-[#D8E3F0] shadow-lg py-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRoundMenuId(null);
                                setRoundModalState({ open: true, round: r });
                              }}
                              className="w-full px-3.5 py-2 text-left hover:bg-[#EAF3FF] font-medium text-[#14233B]"
                            >
                              Schedule / Edit Round
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickRoundStatus(r, "In Progress")}
                              className="w-full px-3.5 py-2 text-left hover:bg-[#EAF3FF] font-medium text-[#0756D9]"
                            >
                              Mark In Progress
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickRoundStatus(r, "Completed")}
                              className="w-full px-3.5 py-2 text-left hover:bg-emerald-50 font-medium text-[#16A34A]"
                            >
                              Mark Completed
                            </button>
                            {rounds.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteRound(r)}
                                className="w-full px-3.5 py-2 text-left hover:bg-red-50 font-medium text-[#DC2626] flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Round
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5 py-1">
                      <RoundStatusBadge status={r.status} />
                      <div className="text-[13px] font-bold text-[#14233B] mt-0.5">
                        {r.status === "Completed" && rEntries.length > 0 ? (
                          <>
                            <span>
                              {rEntries.length} &rarr; {qualifiedCount}
                            </span>
                            <div className="text-[11px] font-medium text-[#64748B]">
                              ({pct}% Qualified)
                            </div>
                          </>
                        ) : rEntries.length > 0 ? (
                          <span>
                            {rEntries.length} Candidate{rEntries.length === 1 ? "" : "s"}
                          </span>
                        ) : r.status === "Upcoming" ? (
                          <span className="font-semibold text-[#64748B]">0 (Planned)</span>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRoundId(r.id);
                        roundSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="text-center text-xs font-semibold text-[#0756D9] hover:underline inline-flex items-center justify-center gap-1 pt-1 border-t border-[#D8E3F0]/70"
                    >
                      See All Candidates <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="hidden sm:flex items-center justify-center text-[#0756D9]/70 shrink-0">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </React.Fragment>
              );
            })}

            {/* Add Next Round Card */}
            <button
              type="button"
              onClick={() => setRoundModalState({ open: true, round: null })}
              className="min-w-[190px] flex-1 rounded-[14px] border-2 border-dashed border-[#BFD4F2] hover:border-[#0756D9] bg-white/75 hover:bg-white p-4 flex flex-col items-center justify-center text-center gap-1.5 transition"
            >
              <span className="w-9 h-9 rounded-full border-2 border-[#0756D9] text-[#0756D9] flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </span>
              <span className="text-sm font-bold text-[#14233B]">Add Next Round</span>
              <span className="text-[11px] text-[#64748B] leading-snug">
                Create another round (e.g., HR Interview, GD, etc.)
              </span>
            </button>
          </div>

          {/* Active Round – Candidates Workspace Card */}
          {activeRound && (
            <div ref={roundSectionRef} className="ph-card p-5 space-y-4">
              {/* Round Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#0756D9]" />
                    <h2 className="ph-section-title">
                      {activeRound.title} &ndash; Candidates
                    </h2>
                    {activeRound.is_published && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-[11px] font-semibold">
                        Published
                      </span>
                    )}
                    {activeRound.scheduled_date && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4FD] border border-[#D8E3F0] text-[#0756D9] text-[11px] font-semibold inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {activeRound.scheduled_date}
                        {activeRound.scheduled_time ? ` • ${activeRound.scheduled_time}` : ""}
                        {activeRound.mode ? ` (${activeRound.mode})` : ""}
                      </span>
                    )}
                    {activeRound.meeting_id && activeRound.mode === "Online" && (
                      <Link
                        href={`/meeting/${activeRound.meeting_id}`}
                        className="px-2.5 py-0.5 rounded-full bg-[#0756D9] text-white text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#0649BA]"
                      >
                        <Video className="w-3 h-3" /> Join Online Meet
                      </Link>
                    )}
                  </div>
                  <p className="text-[13px] text-[#64748B] mt-0.5">
                    Manage candidates for this round. Update results, shortlist for next round, or select/reject directly.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRoundModalState({ open: true, round: activeRound })}
                    className="ph-btn-secondary px-3.5 py-2 text-xs"
                  >
                    <CalendarClock className="w-3.5 h-3.5" /> Schedule / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="ph-btn-neutral px-3.5 py-2 text-xs"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#0756D9]" /> Upload Results (Excel)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManageCandidatesOpen(true)}
                    className="ph-btn-neutral px-3.5 py-2 text-xs"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#0756D9]" /> Add / Remove Candidates
                  </button>
                </div>
              </div>

              {/* 5 Mini KPI Cards inside Active Round Card */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="rounded-[12px] border border-[#D8E3F0] bg-[#F8FBFF] px-3.5 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-[#14233B] leading-tight tabular-nums">
                      {roundCounts.total}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748B] leading-snug">
                      Total Candidates
                    </div>
                  </div>
                </div>

                <div className="rounded-[12px] border border-[#D8E3F0] bg-[#F0FDF4]/60 px-3.5 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-[#16A34A] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-[#14233B] leading-tight tabular-nums">
                      {roundCounts.shortlisted}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748B] leading-snug">
                      Shortlisted for Next Round
                    </div>
                  </div>
                </div>

                <div className="rounded-[12px] border border-[#D8E3F0] bg-[#F5F3FF]/60 px-3.5 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-violet-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-[#14233B] leading-tight tabular-nums">
                      {roundCounts.selected}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748B] leading-snug">
                      Selected (Final)
                    </div>
                  </div>
                </div>

                <div className="rounded-[12px] border border-[#D8E3F0] bg-[#FEF2F2]/60 px-3.5 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
                    <XCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-[#14233B] leading-tight tabular-nums">
                      {roundCounts.rejected}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748B] leading-snug">
                      Rejected
                    </div>
                  </div>
                </div>

                <div className="rounded-[12px] border border-[#D8E3F0] bg-[#FFFBEB]/60 px-3.5 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Pause className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-[#14233B] leading-tight tabular-nums">
                      {roundCounts.onHold}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748B] leading-snug">
                      On Hold
                    </div>
                  </div>
                </div>
              </div>

              {/* Search & Filter Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex xl:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, roll no. or college..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
                  />
                </div>

                <select
                  value={collegeFilter}
                  onChange={(e) => setCollegeFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B] w-full xl:w-44"
                >
                  <option value="All">All Colleges</option>
                  {uniqueColleges.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B] w-full xl:w-40"
                >
                  <option value="All">All Departments</option>
                  {uniqueDepts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B] w-full xl:w-36"
                >
                  <option value="All">All Status</option>
                  <option value="In Review">In Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                  <option value="On Hold">On Hold</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCollegeFilter("All");
                    setDeptFilter("All");
                    setStatusFilter("All");
                  }}
                  className="ph-btn-neutral px-3.5 py-2 text-xs shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0756D9]" /> Reset
                </button>
              </div>

              {/* Round Candidates Table */}
              <div className="ph-table-container">
                <div className="overflow-x-auto">
                  <table className="ph-table min-w-[960px]">
                    <thead>
                      <tr>
                        <th className="w-9">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={toggleSelectAll}
                            aria-label="Select all round candidates"
                          />
                        </th>
                        <th className="w-10">#</th>
                        <th>Candidate</th>
                        <th>College</th>
                        <th>Department</th>
                        <th>Marks / Score</th>
                        <th>Current Status</th>
                        <th>Decision</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRoundEntries.map((c, idx) => {
                        const initials = String(c.full_name || "ST")
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p: string) => p[0] || "")
                          .join("")
                          .toUpperCase();
                        const avatarCls = AVATAR_TONES[idx % AVATAR_TONES.length];
                        const isHighlighted = focusedStudentId === c.id;

                        return (
                          <tr
                            key={c.id}
                            className={isHighlighted ? "bg-[#DCEBFC]/35" : undefined}
                          >
                            <td>
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(c.id)}
                                onChange={() =>
                                  setSelectedIds((prev) =>
                                    prev.includes(c.id)
                                      ? prev.filter((x) => x !== c.id)
                                      : [...prev, c.id]
                                  )
                                }
                                aria-label={`Select ${c.full_name}`}
                              />
                            </td>
                            <td className="text-[#64748B] font-medium">{idx + 1}</td>
                            <td>
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${avatarCls}`}
                                >
                                  {initials}
                                </span>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewCandidate(c)}
                                    className="font-semibold text-[#14233B] hover:text-[#0756D9] text-left block leading-tight"
                                  >
                                    {c.full_name}
                                  </button>
                                  <div className="text-[11px] text-[#64748B]">
                                    {c.enrollment_no || "—"}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="text-[#14233B]">{c.college_name}</td>
                            <td className="text-[#14233B] font-medium">
                              {c.department_code || "—"}
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => setEditDecisionTargets([c])}
                                title="Click to enter or update marks"
                                className="font-semibold text-[#14233B] hover:text-[#0756D9] inline-flex items-center gap-1 group"
                              >
                                <span>{c.marks || "—"}</span>
                                <Pencil className="w-3 h-3 text-[#64748B] opacity-0 group-hover:opacity-100 transition" />
                              </button>
                            </td>
                            <td>
                              <CandidateStatusBadge status={c.round_status} />
                            </td>
                            <td>
                              <div className="inline-flex items-center gap-1.5 relative">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDecision([c.id], "Select")}
                                  className={`px-2.5 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1 transition ${
                                    c.round_status === "Selected"
                                      ? "bg-[#15803D] text-white ring-2 ring-emerald-200"
                                      : "bg-[#16A34A] hover:bg-[#15803D] text-white"
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" /> Select
                                </button>

                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDecision([c.id], "Next Round")}
                                  className="px-2.5 py-1.5 rounded-[8px] border border-[#BFD7F8] bg-white hover:bg-[#EDF4FD] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" /> Next Round
                                </button>

                                <div
                                  className="inline-flex rounded-[8px] border border-red-200 bg-white overflow-visible relative"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleDecision([c.id], "Reject")}
                                    className="px-2.5 py-1.5 hover:bg-red-50 text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1 rounded-l-[8px]"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Reject
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      setOpenRejectMenuStudentId(
                                        openRejectMenuStudentId === c.id ? null : c.id
                                      )
                                    }
                                    aria-label="More decision options"
                                    className="px-1.5 py-1.5 border-l border-red-200 hover:bg-red-50 text-[#DC2626] rounded-r-[8px]"
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>

                                  {openRejectMenuStudentId === c.id && (
                                    <div className="absolute right-0 top-9 z-30 w-44 rounded-xl bg-white border border-[#D8E3F0] shadow-lg py-1.5 text-xs text-left">
                                      <button
                                        type="button"
                                        onClick={() => handleDecision([c.id], "Hold")}
                                        className="w-full px-3.5 py-2 hover:bg-amber-50 font-medium text-amber-700"
                                      >
                                        Put On Hold
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDecision([c.id], "In Review")}
                                        className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B]"
                                      >
                                        Reset to In Review
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td
                              className="text-right relative"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setPreviewCandidate(c)}
                                  title="Preview Candidate Resume"
                                  className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#DCEBFC]/50 text-[#0756D9]"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenRowActionMenuStudentId(
                                      openRowActionMenuStudentId === c.id ? null : c.id
                                    )
                                  }
                                  title="Candidate Options"
                                  className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#EAF3FF] text-[#64748B]"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              </div>

                              {openRowActionMenuStudentId === c.id && (
                                <div className="absolute right-0 top-10 z-30 w-48 rounded-xl bg-white border border-[#D8E3F0] shadow-lg py-1.5 text-left text-xs">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowActionMenuStudentId(null);
                                      setEditDecisionTargets([c]);
                                    }}
                                    className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center gap-2"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-[#0756D9]" /> Enter / Edit Marks
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowActionMenuStudentId(null);
                                      handleMessageCandidate(c);
                                    }}
                                    className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center gap-2"
                                  >
                                    <Mail className="w-3.5 h-3.5 text-[#0756D9]" /> Contact in Messenger
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowActionMenuStudentId(null);
                                      handleUpdateCandidatesList([], [c.id]);
                                    }}
                                    className="w-full px-3.5 py-2 hover:bg-red-50 font-medium text-[#DC2626] flex items-center gap-2"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Remove from Round
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredRoundEntries.length === 0 && (
                  <div className="py-10 px-4 text-center text-sm text-[#64748B] border-t border-[#D8E3F0] bg-white space-y-2.5">
                    <div>
                      {currentRoundEntries.length === 0
                        ? `No candidates added to "${activeRound.title}" yet.`
                        : "No candidates match your current search or filter selection."}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setManageCandidatesOpen(true)}
                        className="ph-btn-secondary px-3.5 py-1.5 text-xs"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add Candidates from Talent Pool
                      </button>
                      <Link
                        href="/company/talent-pool"
                        className="ph-btn-neutral px-3.5 py-1.5 text-xs"
                      >
                        Browse Resume Bank / Talent Pool
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Toolbar matching Reference Screenshot */}
              <div className="pt-3 border-t border-[#D8E3F0] flex flex-wrap items-center justify-between gap-3 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-2 py-1.5 cursor-pointer font-semibold text-[#14233B]">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                    />
                    <span>Select All</span>
                  </label>

                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setOpenBulkMoveMenu((v) => !v)}
                      className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                    >
                      <span>Move to Next Round</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>

                    {openBulkMoveMenu && (
                      <div className="absolute left-0 bottom-10 z-30 w-56 rounded-xl bg-white border border-[#D8E3F0] shadow-lg py-1.5 text-xs">
                        {rounds
                          .filter((r) => r.id !== activeRound.id)
                          .map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() =>
                                handleDecision(selectedIds, "Next Round", { targetRoundId: r.id })
                              }
                              className="w-full px-3.5 py-2 text-left hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center justify-between"
                            >
                              <span>Move to {r.title}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#0756D9]" />
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision(selectedIds, "Reject")}
                    className="px-3.5 py-1.5 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#DC2626] text-[13px] font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision(selectedIds, "Hold")}
                    className="px-3.5 py-1.5 rounded-[10px] border border-amber-200 bg-white hover:bg-amber-50 text-amber-700 text-[13px] font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <Pause className="w-3.5 h-3.5" /> Hold
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const targets = currentRoundEntries.filter((c) => selectedIds.includes(c.id));
                      if (targets.length === 0) {
                        toast("Select candidate(s) first or click a score to edit.", "info");
                        return;
                      }
                      setEditDecisionTargets(targets);
                    }}
                    className="ph-btn-neutral px-3.5 py-1.5 text-[13px]"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#0756D9]" /> Edit Decisions
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDraft}
                    className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Save as Draft
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPublishConfirmOpen(true)}
                    className="ph-btn-primary px-4 py-2 text-[13px]"
                  >
                    <Send className="w-3.5 h-3.5" /> Publish Round Results
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: ALL CANDIDATES
      ================================================================ */}
      {mainTab === "candidates" && (
        <div className="ph-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="ph-section-title">All Candidates in Drive</h2>
              <p className="text-xs text-[#64748B]">
                Track every candidate across all pipeline stages for {activeDrive?.role_title}.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  "Interview_All_Candidates.csv",
                  driveSummary.uniqueStudents.map((s) => ({
                    Name: s.full_name,
                    RollNo: s.enrollment_no,
                    College: s.college_name,
                    Department: s.department_code,
                    CurrentRound:
                      rounds.find((r) => r.id === s.round_id)?.title || "Round",
                    Marks: s.marks || "-",
                    Status: s.round_status,
                  }))
                )
              }
              className="ph-btn-secondary px-3.5 py-2 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="ph-table-container">
            <div className="overflow-x-auto">
              <table className="ph-table min-w-[780px]">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Candidate</th>
                    <th>College</th>
                    <th>Department</th>
                    <th>Latest Round</th>
                    <th>Marks</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {driveSummary.uniqueStudents.map((s, idx) => {
                    const rnd = rounds.find((r) => r.id === s.round_id);
                    return (
                      <tr key={s.id}>
                        <td>{idx + 1}</td>
                        <td>
                          <div className="font-semibold text-[#14233B]">{s.full_name}</div>
                          <div className="text-[11px] text-[#64748B]">{s.enrollment_no}</div>
                        </td>
                        <td>{s.college_name}</td>
                        <td>{s.department_code}</td>
                        <td className="font-medium text-[#0756D9]">{rnd?.title || "—"}</td>
                        <td>{s.marks || "—"}</td>
                        <td>
                          <CandidateStatusBadge status={s.round_status} />
                        </td>
                        <td className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewCandidate(s)}
                              className="ph-btn-neutral px-2.5 py-1 text-xs"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#0756D9]" /> Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (rnd) setSelectedRoundId(rnd.id);
                                setMainTab("pipeline");
                              }}
                              className="ph-btn-secondary px-2.5 py-1 text-xs"
                            >
                              Open Round
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {driveSummary.uniqueStudents.length === 0 && (
              <div className="py-10 px-4 text-center text-sm text-[#64748B] border-t border-[#D8E3F0]">
                No candidates added to this interview drive yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          TAB 3: ROUND RESULTS
      ================================================================ */}
      {mainTab === "results" && (
        <div className="ph-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="ph-section-title">Round-by-Round Qualification Results</h2>
              <p className="text-xs text-[#64748B]">
                Conversion funnel and published status across each interview round.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  "Interview_Round_Results.csv",
                  rounds.map((r, i) => {
                    const re = entriesByRound.get(r.id) || [];
                    return {
                      Order: i + 1,
                      Round: r.title,
                      Status: r.status,
                      TotalCandidates: re.length,
                      Shortlisted: re.filter((e) => e.round_status === "Shortlisted").length,
                      Selected: re.filter((e) => e.round_status === "Selected").length,
                      Rejected: re.filter((e) => e.round_status === "Rejected").length,
                      OnHold: re.filter((e) => e.round_status === "On Hold").length,
                      Published: r.is_published ? "Yes" : "No",
                    };
                  })
                )
              }
              className="ph-btn-secondary px-3.5 py-2 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export Round Summary
            </button>
          </div>

          <div className="ph-table-container">
            <div className="overflow-x-auto">
              <table className="ph-table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Round</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Shortlisted</th>
                    <th>Selected</th>
                    <th>Rejected</th>
                    <th>On Hold</th>
                    <th>Qualification %</th>
                    <th className="text-right">Published</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r, i) => {
                    const re = entriesByRound.get(r.id) || [];
                    const sh = re.filter((e) => e.round_status === "Shortlisted").length;
                    const sel = re.filter((e) => e.round_status === "Selected").length;
                    const rej = re.filter((e) => e.round_status === "Rejected").length;
                    const hold = re.filter((e) => e.round_status === "On Hold").length;
                    const qualRate = re.length > 0 ? `${(((sh + sel) / re.length) * 100).toFixed(1)}%` : "—";
                    return (
                      <tr key={r.id}>
                        <td className="font-semibold text-[#14233B]">
                          {i + 1}. {r.title}
                        </td>
                        <td>
                          <RoundStatusBadge status={r.status} />
                        </td>
                        <td className="font-semibold">{re.length}</td>
                        <td className="font-semibold text-[#0756D9]">{sh}</td>
                        <td className="font-semibold text-[#16A34A]">{sel}</td>
                        <td className="font-semibold text-[#DC2626]">{rej}</td>
                        <td className="font-semibold text-amber-700">{hold}</td>
                        <td className="font-semibold text-[#14233B]">{qualRate}</td>
                        <td className="text-right">
                          {r.is_published ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#16A34A] text-[11px] font-semibold">
                              Published
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B] text-[11px] font-semibold">
                              Draft
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          TAB 4: INTERVIEW DETAILS
      ================================================================ */}
      {mainTab === "details" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 ph-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="ph-section-title">Interview Drive Overview</h2>
              <button
                type="button"
                onClick={() => setDriveModalMode("edit")}
                className="ph-btn-secondary px-3 py-1.5 text-xs"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[#64748B]">Company / Drive Title</div>
                <div className="font-semibold text-[#14233B] text-sm mt-0.5">{activeDrive?.title}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Role / Position</div>
                <div className="font-semibold text-[#14233B] text-sm mt-0.5">{activeDrive?.role_title}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[#64748B]">Batch</div>
                  <div className="font-semibold text-[#14233B] mt-0.5">{activeDrive?.batch_year || "—"}</div>
                </div>
                <div>
                  <div className="text-[#64748B]">Package / CTC</div>
                  <div className="font-semibold text-[#16A34A] mt-0.5">{activeDrive?.package_ctc || "Not specified"}</div>
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Mode / Location</div>
                <div className="font-semibold text-[#14233B] mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0756D9]" />
                  {activeDrive?.location || "On-Campus & Online"}
                </div>
              </div>
              {activeDrive?.description && (
                <div>
                  <div className="text-[#64748B]">Description</div>
                  <p className="text-[#14233B] mt-1 leading-relaxed whitespace-pre-line">
                    {activeDrive.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 ph-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="ph-section-title">Round Schedules &amp; Online Meeting Links</h2>
              <button
                type="button"
                onClick={() => setRoundModalState({ open: true, round: null })}
                className="ph-btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Round
              </button>
            </div>
            <div className="space-y-3">
              {rounds.map((r, i) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl border border-[#D8E3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#14233B] text-sm">
                        {i + 1}. {r.title}
                      </span>
                      <RoundStatusBadge status={r.status} />
                    </div>
                    <div className="text-xs text-[#64748B] mt-1">
                      {r.scheduled_date ? `${r.scheduled_date} • ${r.scheduled_time || ""}` : "Not scheduled yet"}
                      {r.mode ? ` • ${r.mode}` : ""}
                      {r.venue_location ? ` (${r.venue_location})` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {r.meeting_id && r.mode === "Online" && (
                      <Link
                        href={`/meeting/${r.meeting_id}`}
                        className="ph-btn-primary px-3 py-1.5 text-xs"
                      >
                        <Video className="w-3.5 h-3.5" /> Join Meet
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setRoundModalState({ open: true, round: r })}
                      className="ph-btn-secondary px-3 py-1.5 text-xs"
                    >
                      Schedule / Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <EditDriveModal
        open={driveModalMode !== null}
        drive={activeDrive}
        mode={driveModalMode || "edit"}
        onClose={() => setDriveModalMode(null)}
        onSave={handleSaveDrive}
        submitting={busy}
      />

      <RoundFormModal
        open={roundModalState.open}
        round={roundModalState.round}
        onClose={() => setRoundModalState({ open: false, round: null })}
        onSubmit={handleSaveRound}
        submitting={busy}
      />

      <UploadResultsModal
        open={uploadOpen}
        roundTitle={activeRound?.title || "Round"}
        onClose={() => setUploadOpen(false)}
        onUpload={handleBulkUpload}
        submitting={busy}
      />

      <ManageRoundCandidatesModal
        open={manageCandidatesOpen}
        roundTitle={activeRound?.title || "Round"}
        poolCandidates={poolCandidates}
        existingStudentIds={currentRoundEntries.map((c) => c.id)}
        onClose={() => setManageCandidatesOpen(false)}
        onApply={handleUpdateCandidatesList}
        submitting={busy}
      />

      <EditDecisionsModal
        open={editDecisionTargets.length > 0}
        candidates={editDecisionTargets}
        onClose={() => setEditDecisionTargets([])}
        submitting={busy}
        onSave={(payload) =>
          handleDecision(
            editDecisionTargets.map((c) => c.id),
            payload.action,
            { marks: payload.marks, remarks: payload.remarks }
          )
        }
      />

      <CandidateQuickPreviewModal
        open={Boolean(previewCandidate)}
        candidate={previewCandidate}
        onClose={() => setPreviewCandidate(null)}
        onOpenMessenger={handleMessageCandidate}
        onEditMarks={(c) => setEditDecisionTargets([c])}
      />

      <PublishRoundConfirmModal
        open={publishConfirmOpen}
        roundTitle={activeRound?.title || "Round"}
        counts={roundCounts}
        onClose={() => setPublishConfirmOpen(false)}
        onConfirm={handlePublishRound}
        publishing={busy}
      />
    </div>
  );
}
