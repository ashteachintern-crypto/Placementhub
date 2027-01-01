"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Users,
  UserCheck,
  Briefcase,
  Layers,
  Filter,
  RotateCcw,
  Eye,
  Pencil,
  MoreHorizontal,
  Bookmark,
  ChevronDown,
  Search,
  Building2,
  Check,
  XCircle,
  X,
  Plus,
  Send,
  Calendar,
  CalendarClock,
  Mail,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PaginationBar, useConfirm, useToast } from "@/components/ui";
import {
  CandidateReviewView,
  DecisionStatusBadge,
} from "@/components/company/CandidateReviewView";
import {
  ShortlistNextRoundModal,
  EditDecisionModal,
  PublishResultsModal,
  ConfirmPublishModal,
} from "@/components/company/TalentPoolModals";

export default function CompanyTalentPoolPage() {
  const router = useRouter();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [candidates, setCandidates] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [decisionCounts, setDecisionCounts] = useState({
    shortlisted: 0,
    selected: 0,
    rejected: 0,
    interview: 0,
  });
  const [savedFilters, setSavedFilters] = useState<any[]>([]);
  const [savedMenuOpen, setSavedMenuOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [openRowMenuId, setOpenRowMenuId] = useState<number | null>(null);

  // Screen 2: Candidate Review view (opened via Eye icon)
  const [reviewCandidateId, setReviewCandidateId] = useState<number | null>(null);

  // 4 Decision / Publish Popups
  const [shortlistTargets, setShortlistTargets] = useState<any[]>([]);
  const [editDecisionCandidate, setEditDecisionCandidate] = useState<any>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Filter Grid State
  const [keyword, setKeyword] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [min10th, setMin10th] = useState("0");
  const [min12th, setMin12th] = useState("0");
  const [minCgpa, setMinCgpa] = useState("0");
  const [minExp, setMinExp] = useState("0");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [pkgFilter, setPkgFilter] = useState("Any");
  const [jobPrefFilter, setJobPrefFilter] = useState("Any");
  const [locPrefFilter, setLocPrefFilter] = useState("Any");
  const [availFilter, setAvailFilter] = useState("Any");
  const [sortBy, setSortBy] = useState("relevance");

  const tableCardRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/company/talent-pool");
      setCandidates(res.candidates || []);
      setKpis(res.kpis || {});
      setDecisionCounts(
        res.decisionCounts || {
          shortlisted: 0,
          selected: 0,
          rejected: 0,
          interview: 0,
        }
      );
      setSavedFilters(res.savedFilters || []);
    } catch (err: any) {
      toast(err.message || "Failed to load talent pool", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const uniqueColleges = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.college_name).filter(Boolean))),
    [candidates]
  );
  const uniqueBranches = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.department_code).filter(Boolean))),
    [candidates]
  );
  const uniqueYears = useMemo(
    () => Array.from(new Set(candidates.map((c) => String(c.passing_year || "")).filter(Boolean))).sort(),
    [candidates]
  );
  const availableSkills = useMemo(() => {
    const base = new Set<string>([
      "Financial Modelling",
      "Excel",
      "Power BI",
      "SQL",
      "Python",
      "Java",
      "React",
      "TypeScript",
      "Node.js",
    ]);
    for (const c of candidates) {
      for (const s of c.skills || []) {
        if (s) base.add(s);
      }
    }
    return Array.from(base);
  }, [candidates]);

  const filtered = useMemo(() => {
    const list = candidates.filter((c) => {
      if (collegeFilter !== "All" && c.college_name !== collegeFilter) return false;
      if (branchFilter !== "All" && c.department_code !== branchFilter) return false;
      if (yearFilter !== "All" && String(c.passing_year || "") !== yearFilter) return false;
      if (Number(c.tenth_percent) < Number(min10th)) return false;
      if (Number(c.twelfth_percent) < Number(min12th)) return false;
      if (Number(c.cgpa) < Number(minCgpa)) return false;
      if (Number(c.experience_years) < Number(minExp)) return false;

      if (selectedSkills.length > 0) {
        const candSkills = (c.skills || []).map((s: string) => s.toLowerCase());
        const hasAll = selectedSkills.every((reqSkill) =>
          candSkills.some((cs: string) => cs.includes(reqSkill.toLowerCase()))
        );
        if (!hasAll) return false;
      }

      if (
        pkgFilter !== "Any" &&
        !String(c.package_expectation || "").toLowerCase().includes(pkgFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        jobPrefFilter !== "Any" &&
        !String(c.job_preference || "").toLowerCase().includes(jobPrefFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        locPrefFilter !== "Any" &&
        !String(c.location_preference || "").toLowerCase().includes(locPrefFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        availFilter !== "Any" &&
        !String(c.availability || "").toLowerCase().includes(availFilter.toLowerCase())
      ) {
        return false;
      }

      if (
        keyword &&
        !`${c.full_name} ${c.college_name} ${c.department_code} ${(c.skills || []).join(" ")} ${c.job_preference || ""}`
          .toLowerCase()
          .includes(keyword.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "cgpa") return [...list].sort((a, b) => Number(b.cgpa) - Number(a.cgpa));
    if (sortBy === "experience") return [...list].sort((a, b) => Number(b.experience_years) - Number(a.experience_years));
    if (sortBy === "tenth") return [...list].sort((a, b) => Number(b.tenth_percent) - Number(a.tenth_percent));
    return list;
  }, [
    candidates,
    collegeFilter,
    branchFilter,
    yearFilter,
    min10th,
    min12th,
    minCgpa,
    minExp,
    selectedSkills,
    pkgFilter,
    jobPrefFilter,
    locPrefFilter,
    availFilter,
    keyword,
    sortBy,
  ]);

  const pageSize = 5;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const reviewList = filtered.length > 0 ? filtered : candidates;
  const reviewIndex = reviewCandidateId
    ? Math.max(
        0,
        reviewList.findIndex((c) => c.id === reviewCandidateId)
      )
    : -1;
  const reviewCandidate =
    reviewCandidateId !== null
      ? reviewList[reviewIndex] || candidates.find((c) => c.id === reviewCandidateId) || null
      : null;

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllFiltered = () => {
    const ids = filtered.map((c) => c.id);
    setSelectedIds(allFilteredSelected ? [] : ids);
  };

  // Update status helper (Select, Reject, Revert/Applied, or Edit Decision)
  const applyDecision = async (
    ids: number[],
    status: "Shortlisted" | "Interview" | "Selected" | "Rejected" | "Applied",
    extra?: {
      nextRoundName?: string;
      mode?: string;
      scheduledDate?: string;
      scheduledTime?: string;
      duration?: string;
      venueLocation?: string;
      instructions?: string;
    }
  ) => {
    if (ids.length === 0) {
      toast("Select at least one candidate first.", "info");
      return;
    }
    if (!extra && !editDecisionCandidate && (status === "Rejected" || status === "Selected" || status === "Applied")) {
      const ok = await confirm({
        title:
          status === "Selected"
            ? "Mark Candidate Selected?"
            : status === "Rejected"
            ? "Reject Candidate?"
            : "Revert Candidate Decision?",
        message: `Are you sure you want to change ${ids.length} candidate(s) status to "${status}"?`,
        confirmText: status === "Rejected" ? "Yes, Reject" : "Yes, Confirm",
        tone: status === "Rejected" ? "danger" : status === "Applied" ? "warning" : "primary",
      });
      if (!ok) return;
    }
    setActionBusy(true);
    try {
      await apiFetch("/company/talent-pool/decision", {
        method: "POST",
        body: JSON.stringify({ studentIds: ids, status, ...extra }),
      });
      toast(
        status === "Applied"
          ? `Decision reverted to Applied for ${ids.length} candidate(s).`
          : extra?.nextRoundName
          ? `Shortlisted & scheduled "${extra.nextRoundName}" for ${ids.length} candidate(s)!`
          : `Marked ${ids.length} candidate(s) as ${status}.`
      );
      setShortlistTargets([]);
      setEditDecisionCandidate(null);
      setOpenRowMenuId(null);
      await load();
    } catch (err: any) {
      toast(err.message || "Failed to update decision", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    setActionBusy(true);
    try {
      await apiFetch("/company/talent-pool/draft", { method: "POST", body: JSON.stringify({}) });
      toast("Candidate decisions saved as draft.");
      setPublishModalOpen(false);
      await load();
    } catch (err: any) {
      toast(err.message || "Failed to save draft", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmPublish = async () => {
    setActionBusy(true);
    try {
      const res = await apiFetch<{ publishedCount: number }>("/company/talent-pool/publish", {
        method: "POST",
        body: JSON.stringify({}),
      });
      toast(
        `Published interview & selection results (${res.publishedCount || 0} candidate decision(s)) to colleges & students!`
      );
      setConfirmPublishOpen(false);
      setPublishModalOpen(false);
      await load();
    } catch (err: any) {
      toast(err.message || "Failed to publish results", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleContactCandidate = async (candidate: any) => {
    if (!candidate?.user_id) {
      router.push("/company/messenger");
      return;
    }
    try {
      const res = await apiFetch<{ conversationId: number }>("/messenger/conversations", {
        method: "POST",
        body: JSON.stringify({
          participantUserIds: [candidate.user_id],
          isGroup: false,
        }),
      });
      router.push(`/company/messenger?conversationId=${res.conversationId}`);
    } catch (err: any) {
      toast(err.message || "Failed to open Messenger", "error");
    }
  };

  const handleSaveFilter = async () => {
    try {
      await apiFetch("/company/saved-filters", {
        method: "POST",
        body: JSON.stringify({
          filterName: `${branchFilter !== "All" ? branchFilter : "All Branches"} • CGPA ≥ ${minCgpa}`,
          filterPayload: {
            collegeFilter,
            branchFilter,
            yearFilter,
            min10th,
            min12th,
            minCgpa,
            minExp,
            selectedSkills,
            pkgFilter,
            jobPrefFilter,
            locPrefFilter,
            availFilter,
          },
        }),
      });
      toast("Filter preset saved!");
      setSavedMenuOpen(false);
      load();
    } catch (err: any) {
      toast(err.message || "Failed to save filter", "error");
    }
  };

  const applySavedFilter = (sf: any) => {
    const p = sf.filter_payload || {};
    setCollegeFilter(p.collegeFilter || "All");
    setBranchFilter(p.branchFilter || "All");
    setYearFilter(p.yearFilter || "All");
    setMin10th(p.min10th || "0");
    setMin12th(p.min12th || "0");
    setMinCgpa(p.minCgpa || "0");
    setMinExp(p.minExp || "0");
    setSelectedSkills(
      Array.isArray(p.selectedSkills)
        ? p.selectedSkills
        : p.skillFilter && p.skillFilter !== "All"
        ? [p.skillFilter]
        : []
    );
    setPkgFilter(p.pkgFilter || "Any");
    setJobPrefFilter(p.jobPrefFilter || "Any");
    setLocPrefFilter(p.locPrefFilter || "Any");
    setAvailFilter(p.availFilter || "Any");
    setPage(1);
    setSavedMenuOpen(false);
    toast(`Applied saved filter: ${sf.filter_name}`);
  };

  const resetFilters = () => {
    setKeyword("");
    setCollegeFilter("All");
    setBranchFilter("All");
    setYearFilter("All");
    setMin10th("0");
    setMin12th("0");
    setMinCgpa("0");
    setMinExp("0");
    setSelectedSkills([]);
    setPkgFilter("Any");
    setJobPrefFilter("Any");
    setLocPrefFilter("Any");
    setAvailFilter("Any");
    setPage(1);
  };

  const liveCounts = useMemo(() => {
    return {
      shortlisted: candidates.filter((c) => c.decision_status === "Shortlisted").length || decisionCounts.shortlisted,
      selected: candidates.filter((c) => c.decision_status === "Selected").length || decisionCounts.selected,
      rejected: candidates.filter((c) => c.decision_status === "Rejected").length || decisionCounts.rejected,
      interview: candidates.filter((c) => c.decision_status === "Interview").length || decisionCounts.interview,
    };
  }, [candidates, decisionCounts]);

  return (
    <div
      className="space-y-6"
      onClick={() => {
        if (savedMenuOpen) setSavedMenuOpen(false);
        if (openRowMenuId !== null) setOpenRowMenuId(null);
      }}
    >
      {/* Screen 2 vs Screen 1 */}
      {reviewCandidate ? (
        <CandidateReviewView
          candidate={reviewCandidate}
          currentIndex={Math.max(0, reviewIndex)}
          totalCount={reviewList.length}
          onPrev={() => {
            if (reviewIndex > 0) setReviewCandidateId(reviewList[reviewIndex - 1].id);
          }}
          onNext={() => {
            if (reviewIndex < reviewList.length - 1) setReviewCandidateId(reviewList[reviewIndex + 1].id);
          }}
          onBack={() => setReviewCandidateId(null)}
          onContactCandidate={() => handleContactCandidate(reviewCandidate)}
          onOpenInterviewManagement={() =>
            router.push(`/company/interviews?studentId=${reviewCandidate.id}`)
          }
          onOpenShortlist={() => setShortlistTargets([reviewCandidate])}
          onQuickSelect={() => applyDecision([reviewCandidate.id], "Selected")}
          onQuickReject={() => applyDecision([reviewCandidate.id], "Rejected")}
          onRevertDecision={() => applyDecision([reviewCandidate.id], "Applied")}
          busy={actionBusy}
        />
      ) : (
        <>
          {/* Header */}
          <div>
            <div className="ph-breadcrumb">
              Company Panel / Resume Bank / Talent Pool
            </div>
            <div className="flex items-center gap-2.5 mt-1">
              <FileText className="w-6 h-6 text-[#0756D9]" />
              <h1 className="ph-page-title">Resume Bank / Talent Pool</h1>
            </div>
            <p className="text-[14px] font-normal text-[#64748B] mt-1">
              Search, filter and manage candidate resumes from partner colleges.
            </p>
          </div>

          {/* 4 Uniform Statistic Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[10px] bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
                  {kpis.totalResumes ?? 0}
                </div>
                <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">Total Resumes</div>
              </div>
            </div>

            <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[10px] bg-emerald-50 text-[#16A34A] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
                  {kpis.eligibleCandidates ?? 0}
                </div>
                <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
                  Eligible Candidates
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[10px] bg-[#E8F0FE] text-[#2563EB] flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
                  {kpis.partnerColleges ?? 0}
                </div>
                <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
                  Partner Colleges
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[14px] border border-[#D8E3F0] px-4 py-4 min-h-[84px] shadow-card flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[10px] bg-violet-50 text-[#7C3AED] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[22px] sm:text-[24px] font-bold text-[#14233B] leading-tight tabular-nums">
                  {kpis.programsCount ?? 0}
                </div>
                <div className="text-[12px] sm:text-[13px] font-medium text-[#64748B] leading-snug mt-0.5">
                  Programs / Branches
                </div>
              </div>
            </div>
          </div>

          {/* Filter Candidates Card */}
          <div className="ph-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 ph-card-title">
                <Filter className="w-4 h-4 text-[#0756D9]" /> Filter Candidates
              </div>

              <div className="flex items-center gap-2 relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setSavedMenuOpen((v) => !v)}
                  className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#0756D9]" />
                  Save Filter ({savedFilters.length})
                  <ChevronDown className="w-3.5 h-3.5 text-[#0756D9]" />
                </button>

                {savedMenuOpen && (
                  <div className="absolute right-28 top-9 z-30 w-64 rounded-[12px] bg-white border border-[#D8E3F0] shadow-lg p-2 space-y-1 text-[13px]">
                    <button
                      type="button"
                      onClick={handleSaveFilter}
                      className="w-full px-3 py-2 rounded-[8px] bg-[#DCEBFC] hover:bg-[#BFD7F8] text-[#0756D9] font-semibold flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Save Current Filter
                    </button>
                    {savedFilters.length === 0 ? (
                      <div className="px-3 py-2 text-[#64748B]">No saved presets yet.</div>
                    ) : (
                      savedFilters.map((sf) => (
                        <button
                          key={sf.id}
                          type="button"
                          onClick={() => applySavedFilter(sf)}
                          className="w-full px-3 py-2 rounded-[8px] hover:bg-[#EAF3FF] text-left font-medium text-[#14233B] truncate"
                        >
                          {sf.filter_name}
                        </button>
                      ))
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={resetFilters}
                  className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0756D9]" /> Reset Filters
                </button>
              </div>
            </div>

            <div className="rounded-[12px] bg-[#EDF4FD]/75 border border-[#D8E3F0] p-4 space-y-3">
            {/* Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
              <div>
                <label className="ph-label">Search by name</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    value={keyword}
                    onChange={(e) => {
                      setKeyword(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by name, skill, keyword..."
                    className="w-full pl-8 pr-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B] placeholder:text-[#64748B]"
                  />
                </div>
              </div>

              <div>
                <label className="ph-label">College</label>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                  <select
                    value={collegeFilter}
                    onChange={(e) => {
                      setCollegeFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                  >
                    <option value="All">All Colleges</option>
                    {uniqueColleges.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="ph-label">Branch / Program</label>
                <div className="relative">
                  <Layers className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                  <select
                    value={branchFilter}
                    onChange={(e) => {
                      setBranchFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                  >
                    <option value="All">All Branches</option>
                    {uniqueBranches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="ph-label">Passing Year</label>
                <div className="relative">
                  <Briefcase className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                  <select
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                  >
                    <option value="All">All Years</option>
                    {uniqueYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[13px]">
              <div>
                <label className="ph-label">10th Percentage</label>
                <select
                  value={min10th}
                  onChange={(e) => {
                    setMin10th(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="0">Any</option>
                  <option value="75">≥ 75%</option>
                  <option value="80">≥ 80%</option>
                  <option value="85">≥ 85%</option>
                  <option value="90">≥ 90%</option>
                </select>
              </div>

              <div>
                <label className="ph-label">12th Percentage</label>
                <select
                  value={min12th}
                  onChange={(e) => {
                    setMin12th(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="0">Any</option>
                  <option value="75">≥ 75%</option>
                  <option value="80">≥ 80%</option>
                  <option value="85">≥ 85%</option>
                  <option value="90">≥ 90%</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Graduation (CGPA / %)</label>
                <select
                  value={minCgpa}
                  onChange={(e) => {
                    setMinCgpa(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="0">Any</option>
                  <option value="7.0">≥ 7.0 CGPA</option>
                  <option value="7.5">≥ 7.5 CGPA</option>
                  <option value="8.0">≥ 8.0 CGPA</option>
                  <option value="8.5">≥ 8.5 CGPA</option>
                  <option value="9.0">≥ 9.0 CGPA</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Experience</label>
                <select
                  value={minExp}
                  onChange={(e) => {
                    setMinExp(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="0">Any</option>
                  <option value="0.5">≥ 0.5 Years</option>
                  <option value="1">≥ 1 Year</option>
                  <option value="1.5">≥ 1.5 Years</option>
                  <option value="2">≥ 2 Years</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Skills</label>
                <div className="min-h-[38px] px-2 py-1 rounded-[8px] border border-[#D8E3F0] bg-white flex flex-wrap items-center gap-1">
                  {selectedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#0756D9] text-[12px] font-medium"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSkills((prev) => prev.filter((x) => x !== sk));
                          setPage(1);
                        }}
                        aria-label={`Remove ${sk}`}
                        className="hover:text-[#082F63]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val && !selectedSkills.includes(val)) {
                        setSelectedSkills((prev) => [...prev, val]);
                        setPage(1);
                      }
                    }}
                    className="flex-1 min-w-[85px] bg-transparent text-[13px] text-[#64748B] border-none focus:shadow-none py-0.5"
                  >
                    <option value="">Add skills...</option>
                    {availableSkills
                      .filter((s) => !selectedSkills.includes(s))
                      .map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 3 with Apply Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-[13px]">
              <div>
                <label className="ph-label">Package Expectation</label>
                <select
                  value={pkgFilter}
                  onChange={(e) => {
                    setPkgFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="Any">Any</option>
                  <option value="6 – 10">₹6 – 10 LPA</option>
                  <option value="4">₹4+ LPA</option>
                  <option value="8">₹8+ LPA</option>
                  <option value="10">₹10+ LPA</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Job Preference</label>
                <select
                  value={jobPrefFilter}
                  onChange={(e) => {
                    setJobPrefFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="Any">Any</option>
                  <option value="Software">Software Engineer</option>
                  <option value="Analyst">Analyst</option>
                  <option value="Full-Time">Full-Time</option>
                  <option value="Intern">Internship</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Location Preference</label>
                <select
                  value={locPrefFilter}
                  onChange={(e) => {
                    setLocPrefFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="Any">Any</option>
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Bhopal">Bhopal</option>
                  <option value="Remote">Remote</option>
                  <option value="Pune">Pune</option>
                  <option value="Delhi">Delhi NCR</option>
                </select>
              </div>

              <div>
                <label className="ph-label">Availability</label>
                <select
                  value={availFilter}
                  onChange={(e) => {
                    setAvailFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#D8E3F0] bg-white text-[13px] text-[#14233B]"
                >
                  <option value="Any">Any</option>
                  <option value="Immediate">Immediate</option>
                  <option value="1 Month">Within 1 Month</option>
                  <option value="2026">2026 Batch</option>
                </select>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    tableCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    toast(`Showing ${filtered.length} matching candidate(s)`);
                  }}
                  className="w-full ph-btn-primary py-2.5 px-4"
                >
                  <Filter className="w-4 h-4" /> Apply Filters
                </button>
              </div>
            </div>
            </div>
          </div>

          {/* Candidates Table Card matching Screen 1 */}
          <div ref={tableCardRef} className="ph-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 ph-section-title">
                <Users className="w-5 h-5 text-[#0756D9]" />
                <span>Candidates ({filtered.length})</span>
              </div>
              <div className="flex items-center gap-2 text-[13px]">
                <span className="text-[#64748B] font-medium">Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 rounded-[8px] border border-[#D8E3F0] bg-white font-medium text-[#14233B]"
                >
                  <option value="relevance">Relevance</option>
                  <option value="cgpa">Highest CGPA</option>
                  <option value="experience">Experience</option>
                  <option value="tenth">Highest 10th %</option>
                </select>
              </div>
            </div>

            <div className="ph-table-container">
              <table className="ph-table">
                <thead>
                  <tr>
                    <th className="py-3 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={paginated.length > 0 && paginated.every((c) => selectedIds.includes(c.id))}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? paginated.map((c) => c.id) : [])
                        }
                        aria-label="Select candidates on page"
                      />
                    </th>
                    <th>#</th>
                    <th>Candidate Name</th>
                    <th>College</th>
                    <th>Branch</th>
                    <th>CGPA</th>
                    <th>Experience</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length > 0 &&
                    paginated.map((c, idx) => {
                      const initials = String(c.full_name || "ST")
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p: string) => p[0] || "")
                        .join("")
                        .toUpperCase();

                      return (
                        <tr key={c.id}>
                          <td className="py-3 px-3">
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
                          <td className="text-[#64748B]">
                            {(page - 1) * pageSize + idx + 1}
                          </td>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-full bg-[#DCEBFC] text-[#0756D9] text-[11px] font-bold flex items-center justify-center shrink-0">
                                {initials}
                              </span>
                              <button
                                type="button"
                                onClick={() => setReviewCandidateId(c.id)}
                                className="font-semibold text-[#14233B] hover:text-[#0756D9] text-left"
                              >
                                {c.full_name}
                              </button>
                            </div>
                          </td>
                          <td className="text-[#14233B]">{c.college_name}</td>
                          <td className="text-[#14233B]">{c.department_code}</td>
                          <td>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-[12px] font-semibold">
                              {Number(c.cgpa).toFixed(1)}
                            </span>
                          </td>
                          <td className="text-[#14233B] whitespace-nowrap">
                            {c.experience_years} Years
                          </td>
                          <td>
                            <DecisionStatusBadge
                              status={c.decision_status}
                              roundName={c.next_round_name}
                            />
                          </td>
                          <td
                            className="text-right relative"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {/* Eye Icon -> Opens Screen 2 (Candidate Review) */}
                              <button
                                type="button"
                                onClick={() => setReviewCandidateId(c.id)}
                                title="Review Candidate & Resume"
                                className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#DCEBFC]/50 text-[#0756D9] transition"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {/* Pen Icon -> Opens Popup 2 (Edit Decision) */}
                              <button
                                type="button"
                                onClick={() => setEditDecisionCandidate(c)}
                                title="Edit Decision"
                                className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#DCEBFC]/50 text-[#0756D9] transition"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              {/* MoreHorizontal -> Quick Menu */}
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenRowMenuId(openRowMenuId === c.id ? null : c.id)
                                }
                                title="More Options"
                                className="p-1.5 rounded-[8px] border border-[#D8E3F0] bg-white hover:bg-[#EAF3FF] text-[#64748B] hover:text-[#0756D9] transition"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                            </div>

                            {openRowMenuId === c.id && (
                              <div className="absolute right-3 top-10 z-30 w-52 rounded-[12px] bg-white border border-[#D8E3F0] shadow-lg py-1.5 text-left text-[13px]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewCandidateId(c.id);
                                    setOpenRowMenuId(null);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center gap-2"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#0756D9]" /> Candidate Review
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    router.push(`/company/interviews?studentId=${c.id}`);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-[#DCEBFC]/60 font-semibold text-[#0756D9] flex items-center gap-2"
                                >
                                  <CalendarClock className="w-3.5 h-3.5" /> Interview Management
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShortlistTargets([c]);
                                    setOpenRowMenuId(null);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-[#DCEBFC]/50 font-medium text-[#0756D9] flex items-center gap-2"
                                >
                                  <Calendar className="w-3.5 h-3.5" /> Shortlist – Next Round
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyDecision([c.id], "Selected")}
                                  className="w-full px-3.5 py-2 hover:bg-emerald-50 font-medium text-[#16A34A] flex items-center gap-2"
                                >
                                  <Check className="w-3.5 h-3.5" /> Mark Selected
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyDecision([c.id], "Rejected")}
                                  className="w-full px-3.5 py-2 hover:bg-red-50 font-medium text-[#DC2626] flex items-center gap-2"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Mark Rejected
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditDecisionCandidate(c);
                                    setOpenRowMenuId(null);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center gap-2"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-[#0756D9]" /> Edit Decision
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleContactCandidate(c)}
                                  className="w-full px-3.5 py-2 hover:bg-[#EAF3FF] font-medium text-[#14233B] flex items-center gap-2"
                                >
                                  <Mail className="w-3.5 h-3.5 text-[#0756D9]" /> Contact in Messenger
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

            {paginated.length === 0 && (
              <div className="py-10 px-4 text-center text-sm text-[#64748B] border-t border-[#D8E3F0] bg-white">
                No candidates match your filter criteria. Try clicking Reset Filters.
              </div>
            )}

            {/* Bottom Sticky Bulk & Publish Action Bar matching Screen 1 */}
            <div className="pt-3 border-t border-[#D8E3F0] flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-2 py-1.5 cursor-pointer font-medium text-[#14233B]">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                  />
                  <span>Select All ({filtered.length})</span>
                </label>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    const targets = candidates.filter((c) => selectedIds.includes(c.id));
                    if (targets.length === 0) {
                      toast("Select at least one candidate to shortlist.", "info");
                      return;
                    }
                    setShortlistTargets(targets);
                  }}
                  className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                >
                  <FileText className="w-3.5 h-3.5 text-[#0756D9]" /> Shortlist
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => applyDecision(selectedIds, "Selected")}
                  className="px-3.5 py-1.5 rounded-[10px] border border-[#D8E3F0] bg-white hover:bg-emerald-50 hover:border-emerald-200 text-[#14233B] hover:text-[#16A34A] text-[13px] font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Select
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => applyDecision(selectedIds, "Rejected")}
                  className="px-3.5 py-1.5 rounded-[10px] border border-[#D8E3F0] bg-white hover:bg-red-50 hover:border-red-200 text-[#14233B] hover:text-[#DC2626] text-[13px] font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <XCircle className="w-3.5 h-3.5 text-[#DC2626]" /> Reject
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    const firstTarget = candidates.find((c) => selectedIds.includes(c.id));
                    if (!firstTarget) {
                      toast("Select a candidate or click the Pen icon on any row.", "info");
                      return;
                    }
                    setEditDecisionCandidate(firstTarget);
                  }}
                  className="ph-btn-neutral px-3.5 py-1.5 text-[13px]"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0756D9]" /> Edit Status
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    const targetId = selectedIds[0];
                    router.push(
                      targetId
                        ? `/company/interviews?studentId=${targetId}`
                        : "/company/interviews"
                    );
                  }}
                  className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                >
                  <CalendarClock className="w-3.5 h-3.5 text-[#0756D9]" /> Interview Management
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleSaveDraft}
                  className="ph-btn-secondary px-3.5 py-1.5 text-[13px]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#0756D9]" /> Save as Draft
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setPublishModalOpen(true)}
                  className="ph-btn-primary px-4 py-2 text-[13px]"
                >
                  <Send className="w-3.5 h-3.5" /> Publish Results
                </button>
              </div>
            </div>

            <PaginationBar
              total={filtered.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              label="candidates"
            />
          </div>
        </>
      )}

      {/* Popup 1: Shortlist Candidate - Next Round */}
      <ShortlistNextRoundModal
        open={shortlistTargets.length > 0}
        candidates={shortlistTargets}
        onClose={() => setShortlistTargets([])}
        submitting={actionBusy}
        onSubmit={(payload) =>
          applyDecision(
            shortlistTargets.map((c) => c.id),
            "Shortlisted",
            payload
          )
        }
      />

      {/* Popup 2: Edit Decision - Candidate */}
      <EditDecisionModal
        open={Boolean(editDecisionCandidate)}
        candidate={editDecisionCandidate}
        onClose={() => setEditDecisionCandidate(null)}
        submitting={actionBusy}
        onUpdateStatus={(nextStatus, roundName) =>
          applyDecision([editDecisionCandidate.id], nextStatus, {
            nextRoundName: roundName,
          })
        }
        onOpenFullRoundEditor={() => {
          const target = editDecisionCandidate;
          setEditDecisionCandidate(null);
          if (target) setShortlistTargets([target]);
        }}
      />

      {/* Popup 3: Publish Results */}
      <PublishResultsModal
        open={publishModalOpen}
        counts={liveCounts}
        onClose={() => setPublishModalOpen(false)}
        onSaveDraft={handleSaveDraft}
        savingDraft={actionBusy}
        onRequestConfirmPublish={() => setConfirmPublishOpen(true)}
      />

      {/* Popup 4: Confirm Publish */}
      <ConfirmPublishModal
        open={confirmPublishOpen}
        onClose={() => setConfirmPublishOpen(false)}
        onConfirm={handleConfirmPublish}
        publishing={actionBusy}
      />
    </div>
  );
}
