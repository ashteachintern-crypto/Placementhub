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
  Download,
  Eye,
  Bookmark,
  ChevronDown,
  Search,
  Building2,
  Calendar,
  MessageSquare,
  X,
  Plus,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  Modal,
  PaginationBar,
  exportRowsToCsv,
  useToast,
} from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CompanyTalentPoolPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [candidates, setCandidates] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [savedFilters, setSavedFilters] = useState<any[]>([]);
  const [savedMenuOpen, setSavedMenuOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [viewCandidate, setViewCandidate] = useState<any>(null);

  // 13-control Filter Grid matching Resume Bank / Talent Pool UI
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

  // Schedule Interview modal state
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [roundTitle, setRoundTitle] = useState("Technical Screening Interview");
  const [roleTitle, setRoleTitle] = useState("Software Engineer");
  const [scheduledDate, setScheduledDate] = useState("2026-12-28");
  const [startTime, setStartTime] = useState("11:00 AM");
  const [mode, setMode] = useState("Online");
  const [scheduling, setScheduling] = useState(false);
  const [messagingBusy, setMessagingBusy] = useState(false);

  const tableCardRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/company/talent-pool");
      setCandidates(res.candidates || []);
      setKpis(res.kpis || {});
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

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllFiltered = () => {
    const ids = filtered.map((c) => c.id);
    setSelectedIds(allFilteredSelected ? [] : ids);
  };

  const handleShortlistSelected = async () => {
    if (selectedIds.length === 0) {
      toast("Select at least one candidate first.", "info");
      return;
    }
    try {
      await apiFetch("/company/shortlist", {
        method: "POST",
        body: JSON.stringify({ studentIds: selectedIds }),
      });
      toast(`Shortlisted ${selectedIds.length} candidate(s)!`);
      load();
    } catch (err: any) {
      toast(err.message || "Shortlist failed", "error");
    }
  };

  const handleScheduleSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = candidates.filter((c) => selectedIds.includes(c.id));
    if (chosen.length === 0) return;
    setScheduling(true);
    try {
      for (const cand of chosen) {
        await apiFetch("/company/interviews", {
          method: "POST",
          body: JSON.stringify({
            collegeId: cand.college_id,
            studentId: cand.id,
            roundTitle,
            interviewType: "Technical",
            roleTitle,
            scheduledDate,
            startTime,
            mode,
          }),
        });
      }
      toast(`Scheduled interviews for ${chosen.length} candidate(s)!`);
      setScheduleOpen(false);
    } catch (err: any) {
      toast(err.message || "Failed to schedule interviews", "error");
    } finally {
      setScheduling(false);
    }
  };

  const handleSendMessageSelected = async () => {
    const chosen = candidates.filter((c) => selectedIds.includes(c.id));
    if (chosen.length === 0) {
      toast("Select a candidate first to message.", "info");
      return;
    }
    const targetUserIds = chosen.map((c) => c.user_id).filter(Boolean);
    if (targetUserIds.length === 0) {
      router.push("/company/messenger");
      return;
    }
    setMessagingBusy(true);
    try {
      const res = await apiFetch<{ conversationId: number }>("/messenger/conversations", {
        method: "POST",
        body: JSON.stringify({
          participantUserIds: targetUserIds,
          isGroup: targetUserIds.length > 1,
          title: targetUserIds.length > 1 ? "Shortlisted Candidates Outreach" : undefined,
        }),
      });
      router.push(`/company/messenger?conversationId=${res.conversationId}`);
    } catch (err: any) {
      toast(err.message || "Failed to open Messenger", "error");
    } finally {
      setMessagingBusy(false);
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

  return (
    <div className="space-y-6" onClick={() => savedMenuOpen && setSavedMenuOpen(false)}>
      {/* Header */}
      <div>
        <div className="text-xs font-medium text-slate-500">Company Panel / Resume Bank / Talent Pool</div>
        <div className="flex items-center gap-2.5 mt-1">
          <FileText className="w-6 h-6 text-[#1D63ED]" />
          <h1 className="text-2xl font-bold text-[#0F172A]">Resume Bank / Talent Pool</h1>
        </div>
        <p className="text-sm text-slate-500 mt-0.5">
          Search, filter and discover talented students from partner colleges.
        </p>
      </div>

      {/* 4 Tinted KPI Cards matching mockup */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#D6E4FF] bg-[#F4F8FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#1D63ED] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.totalResumes ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Total Resumes</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#CBEFD8] bg-[#F2FBF5] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.eligibleCandidates ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Eligible Candidates</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#CFE3FF] bg-[#F0F7FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#1D63ED] flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.partnerColleges ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Partner Colleges</div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5D7FE] bg-[#F7F3FF] px-4 py-3.5 shadow-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-[#0F172A] leading-tight">{kpis.programsCount ?? 0}</div>
            <div className="text-xs font-medium text-slate-600 truncate">Programs / Branches</div>
          </div>
        </div>
      </div>

      {/* Filter Candidates Card matching mockup */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <Filter className="w-4 h-4 text-[#1D63ED]" /> Filter Candidates
          </div>

          <div className="flex items-center gap-2 relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSavedMenuOpen((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#1D63ED]" />
              Saved Filters ({savedFilters.length})
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {savedMenuOpen && (
              <div className="absolute right-28 top-9 z-30 w-64 rounded-xl bg-white border border-[#E2E8F0] shadow-lg p-2 space-y-1 text-xs">
                <button
                  type="button"
                  onClick={handleSaveFilter}
                  className="w-full px-3 py-2 rounded-lg bg-[#EDF4FF] hover:bg-blue-100 text-[#1D63ED] font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Save Current Filter
                </button>
                {savedFilters.length === 0 ? (
                  <div className="px-3 py-2 text-slate-400">No saved presets yet.</div>
                ) : (
                  savedFilters.map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => applySavedFilter(sf)}
                      className="w-full px-3 py-2 rounded-lg hover:bg-slate-50 text-left font-medium text-[#0F172A] truncate"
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
              className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#1D63ED]" /> Reset Filters
            </button>
          </div>
        </div>

        {/* Row 1 (4 columns) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Keyword Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, skill, keyword..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">College</label>
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={collegeFilter}
                onChange={(e) => {
                  setCollegeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
              >
                <option value="All">All Colleges</option>
                {uniqueColleges.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Branch / Program</label>
            <div className="relative">
              <Layers className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
              >
                <option value="All">All Branches</option>
                {uniqueBranches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Passing Year</label>
            <div className="relative">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
              >
                <option value="All">All Years</option>
                {uniqueYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Row 2 (5 columns matching mockup) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">10th Percentage</label>
            <select
              value={min10th}
              onChange={(e) => {
                setMin10th(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option value="0">Any</option>
              <option value="75">≥ 75%</option>
              <option value="80">≥ 80%</option>
              <option value="85">≥ 85%</option>
              <option value="90">≥ 90%</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">12th Percentage</label>
            <select
              value={min12th}
              onChange={(e) => {
                setMin12th(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option value="0">Any</option>
              <option value="75">≥ 75%</option>
              <option value="80">≥ 80%</option>
              <option value="85">≥ 85%</option>
              <option value="90">≥ 90%</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Graduation (CGPA / %)</label>
            <select
              value={minCgpa}
              onChange={(e) => {
                setMinCgpa(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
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
            <label className="block font-semibold text-[#0F172A] mb-1">Experience</label>
            <select
              value={minExp}
              onChange={(e) => {
                setMinExp(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option value="0">Any</option>
              <option value="0.5">≥ 0.5 Years</option>
              <option value="1">≥ 1 Year</option>
              <option value="1.5">≥ 1.5 Years</option>
              <option value="2">≥ 2 Years</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Skills</label>
            <div className="min-h-[34px] px-2 py-1 rounded-xl border border-[#E2E8F0] bg-white flex flex-wrap items-center gap-1">
              {selectedSkills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D63ED] text-white text-[11px] font-medium"
                >
                  {sk}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSkills((prev) => prev.filter((x) => x !== sk));
                      setPage(1);
                    }}
                    aria-label={`Remove ${sk}`}
                    className="hover:text-blue-200"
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
                className="flex-1 min-w-[85px] bg-transparent text-xs text-slate-500 border-none focus:ring-0 py-0.5"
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

        {/* Row 3 (5 columns: Package Expectation, Job Preference, Location Preference, Availability + Apply Filters button) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs">
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Package Expectation</label>
            <select
              value={pkgFilter}
              onChange={(e) => {
                setPkgFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option value="Any">Any</option>
              <option value="6 – 10">₹6 – 10 LPA</option>
              <option value="4">₹4+ LPA</option>
              <option value="8">₹8+ LPA</option>
              <option value="10">₹10+ LPA</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Job Preference</label>
            <select
              value={jobPrefFilter}
              onChange={(e) => {
                setJobPrefFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option value="Any">Any</option>
              <option value="Software">Software Engineer</option>
              <option value="Analyst">Analyst</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Intern">Internship</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1">Location Preference</label>
            <select
              value={locPrefFilter}
              onChange={(e) => {
                setLocPrefFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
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
            <label className="block font-semibold text-[#0F172A] mb-1">Availability</label>
            <select
              value={availFilter}
              onChange={(e) => {
                setAvailFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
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
              className="w-full ph-btn-primary py-2.5 px-4 text-xs"
            >
              <Search className="w-3.5 h-3.5" /> Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Candidates Table Card */}
      <div ref={tableCardRef} className="bg-white rounded-2xl border border-[#E2E8F0] shadow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base text-[#0F172A]">
            <Users className="w-5 h-5 text-[#1D63ED]" />
            <span>Candidates ({filtered.length})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white font-medium text-[#0F172A]"
            >
              <option value="relevance">Relevance</option>
              <option value="cgpa">Highest CGPA</option>
              <option value="experience">Experience</option>
              <option value="tenth">Highest 10th %</option>
            </select>
            <button
              type="button"
              onClick={() => {
                exportRowsToCsv(
                  "Talent_Pool_Candidates.csv",
                  filtered.map((c) => ({
                    Name: c.full_name,
                    College: c.college_name,
                    Branch: c.department_code,
                    CGPA: c.cgpa,
                    Tenth: `${c.tenth_percent}%`,
                    Twelfth: `${c.twelfth_percent}%`,
                    Experience: `${c.experience_years} Years`,
                    Skills: (c.skills || []).join("; "),
                  }))
                );
                toast("Exported candidate resumes list to CSV!");
              }}
              className="px-3.5 py-1.5 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Resumes
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={paginated.length > 0 && paginated.every((c) => selectedIds.includes(c.id))}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? paginated.map((c) => c.id) : [])
                    }
                    className="rounded border-slate-300 text-[#1D63ED]"
                    aria-label="Select candidates on page"
                  />
                </th>
                <th className="py-2.5 px-2.5">#</th>
                <th className="py-2.5 px-3">Candidate Name</th>
                <th className="py-2.5 px-3">College</th>
                <th className="py-2.5 px-3">Branch</th>
                <th className="py-2.5 px-3">CGPA / %</th>
                <th className="py-2.5 px-3">10th %</th>
                <th className="py-2.5 px-3">12th %</th>
                <th className="py-2.5 px-3">Experience</th>
                <th className="py-2.5 px-3">Key Skills</th>
                <th className="py-2.5 px-3 text-center">Resume</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-400">
                    No candidates match your filter criteria. Try clicking Reset Filters.
                  </td>
                </tr>
              ) : (
                paginated.map((c, idx) => {
                  const initials = String(c.full_name || "ST")
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p: string) => p[0] || "")
                    .join("")
                    .toUpperCase();

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                            )
                          }
                          className="rounded border-slate-300 text-[#1D63ED]"
                          aria-label={`Select ${c.full_name}`}
                        />
                      </td>
                      <td className="py-3 px-2.5 text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#E8F1FF] text-[#1D63ED] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {initials}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                              <span>{c.full_name}</span>
                              {c.is_shortlisted && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                  Shortlisted
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{c.college_name}</td>
                      <td className="py-3 px-3 text-slate-700">{c.department_code}</td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#DCFCE7] text-[#15803D] font-bold">
                          {Number(c.cgpa).toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{Number(c.tenth_percent).toFixed(1)}%</td>
                      <td className="py-3 px-3 text-slate-700">{Number(c.twelfth_percent).toFixed(1)}%</td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{c.experience_years} Years</td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {(c.skills || []).slice(0, 2).map((sk: string) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-md bg-[#E8F1FF] text-[#1D63ED] text-[10px] font-semibold whitespace-nowrap"
                            >
                              {sk}
                            </span>
                          ))}
                          {(c.skills || []).length > 2 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              +{c.skills.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setViewCandidate(c)}
                          title="Open Resume"
                          className="p-1.5 rounded-lg hover:bg-[#EDF4FF] text-[#0F172A] hover:text-[#1D63ED] inline-flex items-center justify-center"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setViewCandidate(c)}
                          className="px-3 py-1.5 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Actions & Pagination matching mockup */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-2 py-1.5 cursor-pointer font-semibold text-[#0F172A]">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="rounded border-slate-300 text-[#1D63ED]"
              />
              <span>Select All ({filtered.length})</span>
            </label>

            <button
              type="button"
              onClick={handleShortlistSelected}
              className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#EDF4FF] hover:border-[#D6E4FF] text-[#0F172A] hover:text-[#1D63ED] font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#1D63ED]" />
              Add to Shortlist{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedIds.length === 0) {
                  toast("Select at least one candidate first to schedule an interview.", "info");
                  return;
                }
                setScheduleOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#EDF4FF] hover:border-[#D6E4FF] text-[#0F172A] hover:text-[#1D63ED] font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Calendar className="w-3.5 h-3.5 text-[#1D63ED]" /> Schedule Interview
            </button>

            <button
              type="button"
              disabled={messagingBusy}
              onClick={handleSendMessageSelected}
              className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#EDF4FF] hover:border-[#D6E4FF] text-[#0F172A] hover:text-[#1D63ED] font-semibold inline-flex items-center gap-1.5 transition"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#1D63ED]" />
              {messagingBusy ? "Opening..." : "Send Message"}
            </button>
          </div>

          <PaginationBar
            total={filtered.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            label="candidates"
          />
        </div>
      </div>

      {/* Candidate Resume Modal */}
      <Modal
        open={Boolean(viewCandidate)}
        onClose={() => setViewCandidate(null)}
        title={viewCandidate?.full_name || "Candidate Resume"}
        subtitle={
          viewCandidate
            ? `${viewCandidate.college_name} • ${viewCandidate.department_code} • CGPA ${viewCandidate.cgpa}`
            : ""
        }
        footer={
          viewCandidate && (
            <div className="w-full flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch("/company/shortlist", {
                      method: "POST",
                      body: JSON.stringify({ studentIds: [viewCandidate.id] }),
                    });
                    toast(`Shortlisted ${viewCandidate.full_name}!`);
                    load();
                  } catch (err: any) {
                    toast(err.message || "Shortlist failed", "error");
                  }
                }}
                className="ph-btn-primary px-4 py-2 text-xs"
              >
                <Briefcase className="w-3.5 h-3.5" /> Add to Shortlist
              </button>
              <button
                type="button"
                onClick={() => setViewCandidate(null)}
                className="ph-btn-secondary px-4 py-2 text-xs"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {viewCandidate && <CvPreviewCard cvData={viewCandidate.cv_data} />}
      </Modal>

      {/* Bulk Schedule Interview Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Interview"
        subtitle={`Create interview session for ${selectedIds.length} selected candidate(s).`}
      >
        <form onSubmit={handleScheduleSelected} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Interview Round *</label>
              <input
                required
                value={roundTitle}
                onChange={(e) => setRoundTitle(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Role *</label>
              <input
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Time *</label>
              <input
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="ph-input bg-white">
                <option>Online</option>
                <option>Offline</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="ph-btn-secondary px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={scheduling} className="ph-btn-primary px-4 py-2 text-xs">
              {scheduling ? "Scheduling..." : "Confirm Schedule"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
