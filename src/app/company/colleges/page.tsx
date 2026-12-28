"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, PaginationBar, StatusBadge, useToast } from "@/components/ui";

export default function CompanyCollegesPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>({ colleges: [], counts: {}, requests: [] });
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [programFilter, setProgramFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [requestedModalOpen, setRequestedModalOpen] = useState(false);
  const [detailCollege, setDetailCollege] = useState<any>(null);

  // Send Placement Request 4-Step View (company.pdf Page 5!)
  const [requestCollege, setRequestCollege] = useState<any>(null);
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

  const filtered = useMemo(() => {
    return (data.colleges || []).filter((c: any) => {
      if (tab === "Requested" && c.request_status !== "Pending") return false;
      if (tab === "Accepted" && c.request_status !== "Accepted") return false;
      if (tab === "Rejected" && c.request_status !== "Rejected") return false;
      if (stateFilter !== "All" && c.state !== stateFilter) return false;
      if (programFilter !== "All" && !String(c.programs_summary || "").includes(programFilter)) return false;
      if (
        search &&
        !`${c.college_name} ${c.college_code} ${c.city} ${c.state}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [data.colleges, tab, stateFilter, programFilter, search]);

  const pageSize = 5;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openSendRequest = (college: any) => {
    setRequestCollege(college);
    setJobTitle("Software Engineer");
    setPackageCtc("₹6.0 LPA");
    setJobDescription("");
  };

  const submitPlacementRequest = async (isDraft: boolean) => {
    if (!requestCollege || !jobTitle.trim() || !packageCtc.trim()) {
      toast("Please fill Job Title and Package (CTC)", "error");
      return;
    }
    try {
      await apiFetch("/company/placement-requests", {
        method: "POST",
        body: JSON.stringify({
          collegeId: requestCollege.id,
          jobTitle,
          jobType,
          numOpenings: Number(numOpenings) || 10,
          hiringMode,
          jobDescription,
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
      toast(
        isDraft
          ? "Saved placement request as draft!"
          : "Placement Request sent to college & posted to Messenger!"
      );
      setRequestCollege(null);
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to submit placement request", "error");
    }
  };

  if (requestCollege) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Company Panel / College Management / Send Placement Request
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Send Placement Request</h1>
            <p className="text-sm text-slate-500">
              Send a placement request to a college with job details and hiring requirements. (Also appears in Messenger!)
            </p>
          </div>
          <button
            onClick={() => setRequestCollege(null)}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Back to College Management
          </button>
        </div>

        {/* Step 1: Select College */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">1</span>
            Select College
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-12 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {requestCollege.college_code}
              </div>
              <div>
                <div className="font-bold text-slate-900">{requestCollege.college_name}</div>
                <div className="text-xs text-slate-500">
                  College Code: {requestCollege.college_code} • {requestCollege.college_type} • {requestCollege.city}, {requestCollege.state}
                </div>
              </div>
            </div>
            <select
              value={requestCollege.id}
              onChange={(e) => {
                const found = data.colleges.find((c: any) => c.id === Number(e.target.value));
                if (found) setRequestCollege(found);
              }}
              className="px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-blue-700"
            >
              {data.colleges.map((c: any) => (
                <option key={c.id} value={c.id}>
                  Change College: {c.college_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 2: Job & Hiring Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">2</span>
            Job &amp; Hiring Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Job Title / Role *</label>
              <input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Software Engineer"
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Job Type *</label>
              <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option>Full-Time</option>
                <option>Internship</option>
                <option>Full-Time &amp; Internship</option>
                <option>Graduate Trainee</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. of Openings *</label>
              <input
                type="number"
                value={numOpenings}
                onChange={(e) => setNumOpenings(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hiring Mode *</label>
              <select value={hiringMode} onChange={(e) => setHiringMode(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option>On-Campus &amp; Online</option>
                <option>Online</option>
                <option>On-Campus</option>
                <option>Hybrid</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Job Description *</label>
              <textarea
                rows={3}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Describe the role, key responsibilities, and work expectations..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Package (CTC) *</label>
              <input
                value={packageCtc}
                onChange={(e) => setPackageCtc(e.target.value)}
                placeholder="e.g., ₹6.0 LPA"
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Employment Type *</label>
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option>Permanent</option>
                <option>Internship + PPO</option>
                <option>Contract</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 3: Eligibility & Requirements */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">3</span>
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
                      eligibleBranches.includes(b) ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Minimum Qualifications *</label>
              <input value={minQualifications} onChange={(e) => setMinQualifications(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Year of Passing *</label>
                <input value={passingYear} onChange={(e) => setPassingYear(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Minimum Aggregate / CGPA *</label>
                <input value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Required Skills *</label>
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-200">
                {skills.map((sk) => (
                  <span key={sk} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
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
                  className="flex-1 min-w-[100px] outline-none text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Placement Process & Timeline */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">4</span>
            Placement Process &amp; Timeline
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application Start Date *</label>
              <input type="date" value={appStart} onChange={(e) => setAppStart(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application End Date *</label>
              <input type="date" value={appEnd} onChange={(e) => setAppEnd(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tentative Hiring Date(s) *</label>
              <input value={tentativeDates} onChange={(e) => setTentativeDates(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Selection Rounds *</label>
              <input value={selectionRounds} onChange={(e) => setSelectionRounds(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => setRequestCollege(null)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            ← Back to College Management
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => submitPlacementRequest(true)}
              className="px-4 py-2.5 rounded-xl border border-blue-200 bg-white text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save as Draft
            </button>
            <button
              type="button"
              onClick={() => submitPlacementRequest(false)}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Send className="w-4 h-4" /> Send Request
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
          <div className="text-xs font-medium text-slate-500">Company Panel / College Management</div>
          <div className="flex items-center gap-2.5 mt-1">
            <Building2 className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">College Management</h1>
          </div>
          <p className="text-sm text-slate-500">
            Discover colleges, send placement requests, and manage your college collaborations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setRequestedModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold"
          >
            View Requested Colleges ({(data.requests || []).length})
          </button>
          <button
            onClick={() => {
              if (data.colleges[0]) openSendRequest(data.colleges[0]);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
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
                tab === t.key ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college by name, code or location..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All States</option>
            <option value="Madhya Pradesh">Madhya Pradesh</option>
          </select>
          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Programs</option>
            <option value="B.Tech">B.Tech</option>
            <option value="M.Tech">M.Tech</option>
            <option value="MCA">MCA</option>
            <option value="MBA">MBA</option>
          </select>
        </div>

        <div className="space-y-3">
          {paginated.map((c: any) => (
            <div
              key={c.id}
              className="p-4 rounded-xl border border-slate-200 hover:border-blue-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-24 h-16 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-xs flex flex-col items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 mb-0.5 opacity-90" />
                  {c.college_code}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-slate-900">{c.college_name}</h3>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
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
                    <Users className="w-3.5 h-3.5 text-blue-600" /> {c.batch_size}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Departments</div>
                  <div className="font-bold text-slate-900 inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" /> {c.department_count || 5}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {c.request_status ? (
                  <>
                    <StatusBadge
                      status={
                        c.request_status === "Accepted"
                          ? "Request Accepted"
                          : c.request_status === "Pending"
                          ? "Request Sent"
                          : "Request Rejected"
                      }
                    />
                    <button
                      onClick={() => openSendRequest(c)}
                      className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold"
                    >
                      Send Another
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => openSendRequest(c)}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Placement Request
                  </button>
                )}
                <button
                  onClick={() => setDetailCollege(c)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> View Details
                </button>
              </div>
            </div>
          ))}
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
