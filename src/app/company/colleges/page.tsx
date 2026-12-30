"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Send,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Users,
  Layers,
  MapPin,
  Plus,
  ArrowLeft,
  Save,
  X,
  AlertCircle,
  CheckSquare,
  MessageSquare,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, PaginationBar, StatusBadge, useToast } from "@/components/ui";

export default function CompanyCollegesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<any>({ colleges: [], counts: {}, requests: [] });
  const [openingChatId, setOpeningChatId] = useState<number | null>(null);
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [programFilter, setProgramFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [requestedModalOpen, setRequestedModalOpen] = useState(false);
  const [detailCollege, setDetailCollege] = useState<any>(null);

  // Selected colleges on directory for quick bulk request
  const [checkedDirectoryIds, setCheckedDirectoryIds] = useState<number[]>([]);

  // Send Placement Request 4-Step View (company.pdf Page 5 + multi-college search + required JD)
  const [requestMode, setRequestMode] = useState(false);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);
  const [collegePickerSearch, setCollegePickerSearch] = useState("");
  const [jdError, setJdError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [jobTitle, setJobTitle] = useState("");
  const [jobType, setJobType] = useState("Full-Time");
  const [numOpenings, setNumOpenings] = useState("10");
  const [hiringMode, setHiringMode] = useState("On-Campus & Online");
  const [jobDescription, setJobDescription] = useState("");
  const [packageCtc, setPackageCtc] = useState("");
  const [employmentType, setEmploymentType] = useState("Permanent");
  const [eligibleBranches, setEligibleBranches] = useState<string[]>(["CSE", "IT", "ECE"]);
  const [minQualifications, setMinQualifications] = useState("B.Tech, B.E., MCA");
  const [passingYear, setPassingYear] = useState("2026");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [skills, setSkills] = useState<string[]>(["Java", "Spring Boot", "SQL"]);
  const [skillInput, setSkillInput] = useState("");
  const [appStart, setAppStart] = useState("2026-12-15");
  const [appEnd, setAppEnd] = useState("2026-12-30");
  const [tentativeDates, setTentativeDates] = useState("05 Jan – 12 Jan 2027");
  const [selectionRounds, setSelectionRounds] = useState("Online Test, Technical, HR");

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch("/company/colleges");
      setData(res);
    } catch (err: any) {
      toast(err.message || "Failed to load colleges", "error");
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const allColleges: any[] = data.colleges || [];
  const uniqueStates = useMemo(
    () => Array.from(new Set(allColleges.map((c) => c.state).filter(Boolean))),
    [allColleges]
  );

  const filtered = useMemo(() => {
    return allColleges.filter((c: any) => {
      if (tab === "Requested" && c.request_status !== "Pending") return false;
      if (tab === "Accepted" && c.request_status !== "Accepted") return false;
      if (tab === "Rejected" && c.request_status !== "Rejected") return false;
      if (stateFilter !== "All" && c.state !== stateFilter) return false;
      if (programFilter !== "All" && !String(c.programs_summary || "").includes(programFilter)) return false;
      if (
        search &&
        !`${c.college_name} ${c.college_code} ${c.city} ${c.state} ${c.programs_summary || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [allColleges, tab, stateFilter, programFilter, search]);

  const pickerFilteredColleges = useMemo(() => {
    const q = collegePickerSearch.trim().toLowerCase();
    if (!q) return allColleges;
    return allColleges.filter((c) =>
      `${c.college_name} ${c.college_code} ${c.city || ""} ${c.state || ""} ${c.programs_summary || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [allColleges, collegePickerSearch]);

  const pageSize = 5;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openSendRequest = (initialIds: number[]) => {
    setSelectedCollegeIds(initialIds);
    setCollegePickerSearch("");
    setJdError(false);
    setJobTitle((prev) => prev || "Software Engineer");
    setPackageCtc((prev) => prev || "₹6.0 LPA");
    setJobDescription("");
    setRequestMode(true);
  };

  const openMessengerWithCollege = async (college: any) => {
    if (!college?.user_id) {
      router.push("/company/messenger");
      return;
    }
    setOpeningChatId(college.id);
    try {
      const res = await apiFetch<{ conversationId: number }>("/messenger/conversations", {
        method: "POST",
        body: JSON.stringify({ participantUserIds: [college.user_id], isGroup: false }),
      });
      router.push(`/company/messenger?conversationId=${res.conversationId}`);
    } catch {
      router.push("/company/messenger");
    } finally {
      setOpeningChatId(null);
    }
  };

  const toggleCollegeSelection = (id: number) => {
    setSelectedCollegeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allCollegesSelected =
    allColleges.length > 0 && allColleges.every((c) => selectedCollegeIds.includes(c.id));

  const allFilteredSelected =
    pickerFilteredColleges.length > 0 &&
    pickerFilteredColleges.every((c) => selectedCollegeIds.includes(c.id));

  const toggleSelectAllColleges = () => {
    if (allCollegesSelected) {
      setSelectedCollegeIds([]);
    } else {
      setSelectedCollegeIds(allColleges.map((c) => c.id));
    }
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = pickerFilteredColleges.map((c) => c.id);
    if (allFilteredSelected) {
      setSelectedCollegeIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedCollegeIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const submitPlacementRequest = async (isDraft: boolean) => {
    if (selectedCollegeIds.length === 0) {
      toast("Please select at least one college (or click Send to Everyone).", "error");
      return;
    }
    if (!jobTitle.trim() || !packageCtc.trim()) {
      toast("Please fill Job Title / Role and Package (CTC).", "error");
      return;
    }
    if (!isDraft && !jobDescription.trim()) {
      setJdError(true);
      toast("Job Description (JD) is required before sending the placement request.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ count: number }>("/company/placement-requests", {
        method: "POST",
        body: JSON.stringify({
          collegeIds: selectedCollegeIds,
          jobTitle,
          jobType,
          numOpenings: Number(numOpenings) || 10,
          hiringMode,
          jobDescription: jobDescription.trim(),
          packageCtc,
          employmentType,
          eligibleBranches,
          minQualifications,
          passingYears: [Number(passingYear) || 2026],
          minCgpa: Number(minCgpa) || 6.0,
          requiredSkills: skills,
          applicationStartDate: appStart,
          applicationEndDate: appEnd,
          tentativeHiringDates: tentativeDates,
          selectionRounds: selectionRounds.split(",").map((s) => s.trim()).filter(Boolean),
          isDraft,
        }),
      });
      const count = res.count || selectedCollegeIds.length;
      toast(
        isDraft
          ? `Saved placement request draft for ${count} college${count > 1 ? "s" : ""}!`
          : `Placement Request sent to ${count} college${count > 1 ? "s" : ""} & posted to Messenger!`
      );
      setRequestMode(false);
      setCheckedDirectoryIds([]);
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to submit placement request", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (requestMode) {
    const selectedCollegesList = allColleges.filter((c) => selectedCollegeIds.includes(c.id));

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="ph-breadcrumb">
              Company Panel / College Management / Send Placement Request
            </div>
            <h1 className="ph-page-title mt-1">Send Placement Request</h1>
            <p className="text-sm text-slate-500 mt-1">
              Search and select multiple colleges or send to everyone with required Job Description (JD) &amp; hiring details.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRequestMode(false)}
            className="ph-btn-secondary px-4 py-2 text-xs self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" /> Back to College Management
          </button>
        </div>

        {/* Step 1: Search & Select Colleges (Single, Many, or Everyone!) */}
        <div className="ph-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
              <span className="w-6 h-6 rounded-full bg-[#1D63ED] text-white text-xs flex items-center justify-center">
                1
              </span>
              Select Colleges (Search, Multi-Select, or Send to Everyone)
              <span className="px-2.5 py-0.5 rounded-full bg-[#E8F1FF] text-[#1D63ED] text-xs font-semibold">
                {selectedCollegeIds.length} / {allColleges.length} Selected
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAllColleges}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  allCollegesSelected
                    ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                    : "bg-[#EDF4FF] text-[#1D63ED] border-[#D6E4FF] hover:bg-blue-100"
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                {allCollegesSelected ? `All ${allColleges.length} Selected` : `Send to Everyone (All ${allColleges.length})`}
              </button>

              {collegePickerSearch.trim() && pickerFilteredColleges.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700"
                >
                  {allFilteredSelected
                    ? `Unselect Filtered (${pickerFilteredColleges.length})`
                    : `Select Filtered (${pickerFilteredColleges.length})`}
                </button>
              )}

              {selectedCollegeIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCollegeIds([])}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-600"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Live Search Bar inside Step 1 */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              value={collegePickerSearch}
              onChange={(e) => setCollegePickerSearch(e.target.value)}
              placeholder="Search colleges by name, code (e.g. ABCIT001), city, state, or program..."
              className="ph-input pl-10"
            />
          </div>

          {/* Selected College Summary Pills */}
          {selectedCollegesList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 p-3 rounded-xl bg-[#EDF4FF]/70 border border-[#D6E4FF]">
              <span className="text-[11px] font-bold text-[#1D63ED] mr-1">Target Recipients:</span>
              {selectedCollegesList.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#D6E4FF] text-xs font-semibold text-[#0F172A]"
                >
                  <span className="text-[10px] font-bold text-[#1D63ED]">{c.college_code}</span>
                  <span>{c.college_name}</span>
                  <button
                    type="button"
                    onClick={() => toggleCollegeSelection(c.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label={`Remove ${c.college_name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Multi-select Checklist of Search Results */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {pickerFilteredColleges.length === 0 ? (
              <div className="md:col-span-2 p-6 text-center text-xs text-slate-400 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                No colleges matched &quot;{collegePickerSearch}&quot;.
              </div>
            ) : (
              pickerFilteredColleges.map((c: any) => {
                const checked = selectedCollegeIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-3 transition ${
                      checked
                        ? "bg-[#EDF4FF]/60 border-[#1D63ED] shadow-sm"
                        : "bg-white border-[#E2E8F0] hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCollegeSelection(c.id)}
                        className="rounded border-slate-300 text-[#1D63ED] shrink-0"
                      />
                      <div className="w-14 h-10 rounded-lg bg-gradient-to-br from-[#0C2346] to-[#1D63ED] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                        {c.college_code}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-[#0F172A] truncate">{c.college_name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {c.college_type} • {c.city}, {c.state} • {c.batch_size} students
                        </div>
                      </div>
                    </div>
                    {c.request_status && (
                      <div className="shrink-0">
                        <StatusBadge status={c.request_status} />
                      </div>
                    )}
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Step 2: Job & Hiring Details (JD is REQUIRED!) */}
        <div className="ph-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
              <span className="w-6 h-6 rounded-full bg-[#1D63ED] text-white text-xs flex items-center justify-center">
                2
              </span>
              Job &amp; Hiring Details
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Job Description (JD) is mandatory before sending
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Job Title / Role <span className="text-rose-500">*</span>
              </label>
              <input
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Software Engineer"
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Job Type <span className="text-rose-500">*</span>
              </label>
              <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="ph-input bg-white">
                <option>Full-Time</option>
                <option>Internship</option>
                <option>Full-Time &amp; Internship</option>
                <option>Graduate Trainee</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                No. of Openings <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                value={numOpenings}
                onChange={(e) => setNumOpenings(e.target.value)}
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Hiring Mode <span className="text-rose-500">*</span>
              </label>
              <select value={hiringMode} onChange={(e) => setHiringMode(e.target.value)} className="ph-input bg-white">
                <option>On-Campus &amp; Online</option>
                <option>Online</option>
                <option>On-Campus</option>
                <option>Hybrid</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">
                  Job Description (JD) <span className="text-rose-500">*</span>
                </label>
                <span className={`text-[10px] font-semibold ${jobDescription.trim() ? "text-emerald-600" : "text-rose-500"}`}>
                  {jobDescription.trim() ? `${jobDescription.trim().length} chars added` : "Required to send"}
                </span>
              </div>
              <textarea
                rows={4}
                required
                value={jobDescription}
                onChange={(e) => {
                  setJobDescription(e.target.value);
                  if (e.target.value.trim()) setJdError(false);
                }}
                placeholder="Enter complete Job Description (role summary, responsibilities, tech stack, location, bond/internship terms)..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm ${
                  jdError ? "border-rose-400 bg-rose-50/40" : "border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
                }`}
              />
              {jdError && (
                <p className="mt-1 text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Please fill the Job Description (JD) before sending your placement request.
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Package (CTC) <span className="text-rose-500">*</span>
              </label>
              <input
                required
                value={packageCtc}
                onChange={(e) => setPackageCtc(e.target.value)}
                placeholder="e.g., ₹6.0 LPA"
                className="ph-input bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Employment Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="ph-input bg-white"
              >
                <option>Permanent</option>
                <option>Internship + PPO</option>
                <option>Contract</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 3: Eligibility & Requirements */}
        <div className="ph-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <span className="w-6 h-6 rounded-full bg-[#1D63ED] text-white text-xs flex items-center justify-center">
              3
            </span>
            Eligibility &amp; Requirements
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Eligible Programs / Branches *</label>
              <div className="flex flex-wrap gap-1.5">
                {["CSE", "IT", "ECE", "ME", "CE", "Finance"].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() =>
                      setEligibleBranches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]))
                    }
                    className={`px-3 py-1 rounded-lg border font-medium ${
                      eligibleBranches.includes(b)
                        ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                        : "bg-white text-slate-700 border-[#E2E8F0]"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Minimum Qualifications *</label>
              <input value={minQualifications} onChange={(e) => setMinQualifications(e.target.value)} className="ph-input bg-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Year of Passing *</label>
                <input value={passingYear} onChange={(e) => setPassingYear(e.target.value)} className="ph-input bg-white" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Minimum Aggregate / CGPA *</label>
                <input value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} className="ph-input bg-white" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Required Skills *</label>
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                {skills.map((sk) => (
                  <span key={sk} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E8F1FF] text-[#1D63ED] font-medium">
                    {sk}
                    <button type="button" onClick={() => setSkills(skills.filter((x) => x !== sk))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && skillInput.trim()) {
                      e.preventDefault();
                      setSkills([...skills, skillInput.trim()]);
                      setSkillInput("");
                    }
                  }}
                  placeholder="Add skill + Enter..."
                  className="flex-1 min-w-[100px] bg-transparent outline-none text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Placement Process & Timeline */}
        <div className="ph-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <span className="w-6 h-6 rounded-full bg-[#1D63ED] text-white text-xs flex items-center justify-center">
              4
            </span>
            Placement Process &amp; Timeline
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application Start Date *</label>
              <input type="date" value={appStart} onChange={(e) => setAppStart(e.target.value)} className="ph-input bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application End Date *</label>
              <input type="date" value={appEnd} onChange={(e) => setAppEnd(e.target.value)} className="ph-input bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tentative Hiring Date(s) *</label>
              <input value={tentativeDates} onChange={(e) => setTentativeDates(e.target.value)} className="ph-input bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Selection Rounds *</label>
              <input value={selectionRounds} onChange={(e) => setSelectionRounds(e.target.value)} className="ph-input bg-white" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => setRequestMode(false)}
            className="ph-btn-secondary px-4 py-2.5 text-xs"
          >
            ← Back to College Management
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitPlacementRequest(true)}
              className="px-4 py-2.5 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save as Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitPlacementRequest(false)}
              className="ph-btn-primary px-5 py-2.5 text-xs"
            >
              <Send className="w-4 h-4" />
              {submitting
                ? "Sending..."
                : selectedCollegeIds.length === 0
                ? "Send Request"
                : allCollegesSelected
                ? `Send Request to Everyone (${selectedCollegeIds.length})`
                : `Send Request (${selectedCollegeIds.length} College${selectedCollegeIds.length > 1 ? "s" : ""})`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">Company Panel / College Management</div>
          <div className="flex items-center gap-2.5 mt-1">
            <Building2 className="w-6 h-6 text-[#1D63ED]" />
            <h1 className="ph-page-title">College Management</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Discover colleges, search &amp; send placement requests to multiple colleges or everyone, and track responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setRequestedModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] text-xs font-semibold"
          >
            View Requested Colleges ({(data.requests || []).length})
          </button>
          {checkedDirectoryIds.length > 0 && (
            <button
              onClick={() => openSendRequest(checkedDirectoryIds)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Send className="w-4 h-4" /> Send to Selected ({checkedDirectoryIds.length})
            </button>
          )}
          <button
            onClick={() => openSendRequest(allColleges.map((c) => c.id))}
            className="px-3.5 py-2 rounded-xl border border-[#D6E4FF] bg-[#EDF4FF] hover:bg-blue-100 text-[#1D63ED] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CheckSquare className="w-4 h-4" /> Send to Everyone ({allColleges.length})
          </button>
          <button
            onClick={() =>
              openSendRequest(
                checkedDirectoryIds.length > 0
                  ? checkedDirectoryIds
                  : allColleges[0]
                  ? [allColleges[0].id]
                  : []
              )
            }
            className="ph-btn-primary px-4 py-2 text-xs"
          >
            <Plus className="w-4 h-4" /> Send New Request
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard icon={<Building2 className="w-5 h-5" />} value={data.counts?.total ?? 0} label="Total Colleges" tone="blue" />
        <KpiCard icon={<Send className="w-5 h-5" />} value={data.counts?.requested ?? 0} label="Requests Sent" tone="indigo" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={data.counts?.accepted ?? 0} label="Accepted" tone="green" />
        <KpiCard icon={<XCircle className="w-5 h-5" />} value={data.counts?.rejected ?? 0} label="Rejected" tone="rose" />
      </div>

      {/* Filter & College Cards */}
      <div className="ph-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "All", label: `All Colleges (${data.counts?.total ?? 0})` },
              { key: "Requested", label: `Requested (${data.counts?.requested ?? 0})` },
              { key: "Accepted", label: `Accepted (${data.counts?.accepted ?? 0})` },
              { key: "Rejected", label: `Rejected (${data.counts?.rejected ?? 0})` },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  tab === t.key ? "bg-[#1D63ED] text-white border-[#1D63ED]" : "bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const filteredIds = filtered.map((c: any) => c.id);
              const allChecked = filteredIds.length > 0 && filteredIds.every((id) => checkedDirectoryIds.includes(id));
              setCheckedDirectoryIds(allChecked ? [] : filteredIds);
            }}
            className="text-xs font-semibold text-[#1D63ED] hover:underline"
          >
            {filtered.length > 0 && filtered.every((c: any) => checkedDirectoryIds.includes(c.id))
              ? "Unselect All Colleges"
              : `Select All (${filtered.length}) for Bulk Request`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search college by name, code or location..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
            />
          </div>
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
          >
            <option value="All">All States</option>
            {uniqueStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={programFilter}
            onChange={(e) => {
              setProgramFilter(e.target.value);
              setPage(1);
            }}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
          >
            <option value="All">All Programs</option>
            <option value="B.Tech">B.Tech</option>
            <option value="M.Tech">M.Tech</option>
            <option value="MCA">MCA</option>
            <option value="MBA">MBA</option>
          </select>
        </div>

        <div className="space-y-3">
          {paginated.map((c: any) => {
            const isChecked = checkedDirectoryIds.includes(c.id);
            return (
              <div
                key={c.id}
                className={`p-4 rounded-xl border bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${
                  isChecked ? "border-[#1D63ED] bg-[#EDF4FF]/30" : "border-[#E2E8F0] hover:border-blue-200"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() =>
                      setCheckedDirectoryIds((prev) =>
                        prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                      )
                    }
                    className="rounded border-slate-300 text-[#1D63ED] shrink-0"
                    aria-label={`Select ${c.college_name}`}
                  />
                  <div className="w-24 h-16 rounded-xl bg-gradient-to-br from-[#0C2346] to-[#1D63ED] text-white font-bold text-xs flex flex-col items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 mb-0.5 opacity-90" />
                    {c.college_code}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-[#0F172A]">{c.college_name}</h3>
                      <span className="px-2 py-0.5 rounded bg-[#E8F1FF] text-[#1D63ED] text-[10px] font-semibold">
                        {c.college_type}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>Code: {c.college_code}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {c.city}, {c.state}</span>
                      <span>• {c.programs_summary}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <div className="text-slate-400">Batch Size</div>
                    <div className="font-bold text-slate-900 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#1D63ED]" /> {c.batch_size}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Departments</div>
                    <div className="font-bold text-slate-900 inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-indigo-600" /> {c.department_count || 5}
                    </div>
                  </div>
                </div>

                <div className="flex flex-row lg:flex-col items-stretch gap-2 lg:w-44 shrink-0">
                  <button
                    type="button"
                    disabled={openingChatId === c.id}
                    onClick={() => openMessengerWithCollege(c)}
                    className="ph-btn-primary px-4 py-2 text-xs justify-center"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {openingChatId === c.id ? "Opening..." : "Messenger"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailCollege(c)}
                    className="ph-btn-secondary px-4 py-2 text-xs justify-center"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} label="colleges" />
      </div>

      {/* Requested Colleges History Modal */}
      <Modal
        open={requestedModalOpen}
        onClose={() => setRequestedModalOpen(false)}
        title="Sent Placement Requests"
        subtitle="Track all placement requests sent to colleges (and drafts)."
        maxWidth="max-w-3xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <th className="py-2 px-3">College</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Package</th>
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.requests || []).map((r: any) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{r.college_name}</td>
                  <td className="py-2.5 px-3">{r.job_title}</td>
                  <td className="py-2.5 px-3">{r.package_ctc}</td>
                  <td className="py-2.5 px-3">{new Date(r.request_date).toLocaleDateString("en-GB")}</td>
                  <td className="py-2.5 px-3"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* College Detail Modal */}
      <Modal
        open={Boolean(detailCollege)}
        onClose={() => setDetailCollege(null)}
        title={detailCollege?.college_name || "College Details"}
        subtitle={detailCollege ? `${detailCollege.college_code} • ${detailCollege.city}, ${detailCollege.state}` : ""}
        footer={
          detailCollege && (
            <div className="w-full flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={openingChatId === detailCollege.id}
                onClick={() => openMessengerWithCollege(detailCollege)}
                className="ph-btn-primary px-4 py-2 text-xs"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {openingChatId === detailCollege.id ? "Opening..." : "Open in Messenger"}
              </button>
              <button
                type="button"
                onClick={() => setDetailCollege(null)}
                className="ph-btn-secondary px-4 py-2 text-xs"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {detailCollege && (
          <div className="space-y-3 text-xs text-slate-700">
            <div><strong>Affiliated University:</strong> {detailCollege.affiliated_university}</div>
            <div><strong>Accreditation:</strong> {detailCollege.accreditation}</div>
            <div><strong>Programs:</strong> {detailCollege.programs_summary}</div>
            <div><strong>Placement Officer:</strong> {detailCollege.officer_name} ({detailCollege.officer_email})</div>
            <div><strong>Address:</strong> {detailCollege.full_address}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
