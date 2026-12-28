"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Users,
  Building2,
  Layers,
  Filter,
  RotateCcw,
  Download,
  Eye,
  Bookmark,
  Briefcase,
  Calendar,
  MessageSquare,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, PaginationBar, exportRowsToCsv, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CompanyTalentPoolPage() {
  const { toast } = useToast();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [savedFilters, setSavedFilters] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [viewCandidate, setViewCandidate] = useState<any>(null);

  // Filters matching company.pdf Page 8
  const [keyword, setKeyword] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [min10th, setMin10th] = useState("0");
  const [min12th, setMin12th] = useState("0");
  const [minCgpa, setMinCgpa] = useState("0");
  const [minExp, setMinExp] = useState("0");
  const [skillFilter, setSkillFilter] = useState("All");
  const [sortBy, setSortBy] = useState("relevance");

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

  const filtered = useMemo(() => {
    const list = candidates.filter((c) => {
      if (collegeFilter !== "All" && c.college_name !== collegeFilter) return false;
      if (branchFilter !== "All" && c.department_code !== branchFilter) return false;
      if (Number(c.tenth_percent) < Number(min10th)) return false;
      if (Number(c.twelfth_percent) < Number(min12th)) return false;
      if (Number(c.cgpa) < Number(minCgpa)) return false;
      if (Number(c.experience_years) < Number(minExp)) return false;
      if (skillFilter !== "All" && !(c.skills || []).includes(skillFilter)) return false;
      if (
        keyword &&
        !`${c.full_name} ${c.college_name} ${(c.skills || []).join(" ")}`.toLowerCase().includes(keyword.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "cgpa") return [...list].sort((a, b) => Number(b.cgpa) - Number(a.cgpa));
    if (sortBy === "experience") return [...list].sort((a, b) => Number(b.experience_years) - Number(a.experience_years));
    return list;
  }, [candidates, collegeFilter, branchFilter, min10th, min12th, minCgpa, minExp, skillFilter, keyword, sortBy]);

  const pageSize = 5;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleShortlistSelected = async () => {
    if (selectedIds.length === 0) {
      toast("Select at least one candidate first", "info");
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

  const handleSaveFilter = async () => {
    try {
      await apiFetch("/company/saved-filters", {
        method: "POST",
        body: JSON.stringify({
          filterName: `${branchFilter} • CGPA ≥ ${minCgpa}`,
          filterPayload: { collegeFilter, branchFilter, min10th, min12th, minCgpa, minExp, skillFilter },
        }),
      });
      toast("Filter preset saved!");
      load();
    } catch (err: any) {
      toast(err.message || "Failed to save filter", "error");
    }
  };

  const resetFilters = () => {
    setKeyword("");
    setCollegeFilter("All");
    setBranchFilter("All");
    setMin10th("0");
    setMin12th("0");
    setMinCgpa("0");
    setMinExp("0");
    setSkillFilter("All");
    setPage(1);
  };

  const uniqueColleges = Array.from(new Set(candidates.map((c) => c.college_name)));

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-slate-500">Company Panel / Resume Bank / Talent Pool</div>
        <div className="flex items-center gap-2.5 mt-1">
          <FileText className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">Resume Bank / Talent Pool</h1>
        </div>
        <p className="text-sm text-slate-500">Search, filter and discover talented students from partner colleges.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard icon={<FileText className="w-5 h-5" />} value={kpis.totalResumes ?? 0} label="Total Resumes" tone="blue" />
        <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.eligibleCandidates ?? 0} label="Eligible Candidates" tone="green" />
        <KpiCard icon={<Building2 className="w-5 h-5" />} value={kpis.partnerColleges ?? 0} label="Partner Colleges" tone="indigo" />
        <KpiCard icon={<Layers className="w-5 h-5" />} value={kpis.programsCount ?? 0} label="Programs / Branches" tone="purple" />
      </div>

      {/* Filter Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Filter className="w-4 h-4 text-blue-600" /> Filter Candidates
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveFilter}
              className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Bookmark className="w-3.5 h-3.5" /> Save Filter ({savedFilters.length})
            </button>
            <button
              onClick={resetFilters}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Keyword Search</label>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by name, skill, keyword..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">College</label>
            <select value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="All">All Colleges</option>
              {uniqueColleges.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Branch / Program</label>
            <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="All">All Branches</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="ECE">ECE</option>
              <option value="ME">ME</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Skills</label>
            <select value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="All">All Skills</option>
              <option value="Financial Modelling">Financial Modelling</option>
              <option value="Python">Python</option>
              <option value="Java">Java</option>
              <option value="React">React</option>
              <option value="SQL">SQL</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">10th Percentage</label>
            <select value={min10th} onChange={(e) => setMin10th(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="0">Any</option>
              <option value="85">≥ 85%</option>
              <option value="90">≥ 90%</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">12th Percentage</label>
            <select value={min12th} onChange={(e) => setMin12th(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="0">Any</option>
              <option value="85">≥ 85%</option>
              <option value="90">≥ 90%</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Graduation (CGPA)</label>
            <select value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="0">Any</option>
              <option value="7.5">≥ 7.5 CGPA</option>
              <option value="8.0">≥ 8.0 CGPA</option>
              <option value="8.5">≥ 8.5 CGPA</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Experience</label>
            <select value={minExp} onChange={(e) => setMinExp(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
              <option value="0">Any</option>
              <option value="1">≥ 1 Year</option>
              <option value="1.5">≥ 1.5 Years</option>
            </select>
          </div>
        </div>
      </div>

      {/* Candidates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-bold text-slate-900">Candidates ({filtered.length})</div>
          <div className="flex items-center gap-2 text-xs">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white">
              <option value="relevance">Sort By: Relevance</option>
              <option value="cgpa">Sort By: Highest CGPA</option>
              <option value="experience">Sort By: Experience</option>
            </select>
            <button
              onClick={() => {
                exportRowsToCsv(
                  "Talent_Pool_Candidates.csv",
                  filtered.map((c) => ({
                    Name: c.full_name,
                    College: c.college_name,
                    Branch: c.department_code,
                    CGPA: c.cgpa,
                    Tenth: c.tenth_percent,
                    Twelfth: c.twelfth_percent,
                    Experience: c.experience_years,
                    Skills: (c.skills || []).join("; "),
                  }))
                );
                toast("Exported candidate list to CSV!");
              }}
              className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 font-semibold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Export Resumes
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <th className="py-2.5 px-3">
                  <input
                    type="checkbox"
                    checked={paginated.length > 0 && paginated.every((c) => selectedIds.includes(c.id))}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? paginated.map((c) => c.id) : [])
                    }
                  />
                </th>
                <th className="py-2.5 px-3">Candidate Name</th>
                <th className="py-2.5 px-3">College</th>
                <th className="py-2.5 px-3">Branch</th>
                <th className="py-2.5 px-3">CGPA</th>
                <th className="py-2.5 px-3">10th %</th>
                <th className="py-2.5 px-3">12th %</th>
                <th className="py-2.5 px-3">Experience</th>
                <th className="py-2.5 px-3">Key Skills</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c.id)}
                      onChange={() =>
                        setSelectedIds((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                      }
                    />
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {c.full_name}
                    {c.is_shortlisted && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px]">Shortlisted</span>
                    )}
                  </td>
                  <td className="py-3 px-3">{c.college_name}</td>
                  <td className="py-3 px-3">{c.department_code}</td>
                  <td className="py-3 px-3 font-bold text-slate-900">{c.cgpa}</td>
                  <td className="py-3 px-3">{c.tenth_percent}%</td>
                  <td className="py-3 px-3">{c.twelfth_percent}%</td>
                  <td className="py-3 px-3">{c.experience_years} Years</td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.skills || []).slice(0, 2).map((sk: string) => (
                        <span key={sk} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-medium">
                          {sk}
                        </span>
                      ))}
                      {(c.skills || []).length > 2 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                          +{c.skills.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setViewCandidate(c)}
                      className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bulk Actions Footer Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleShortlistSelected}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5" /> Add to Shortlist ({selectedIds.length})
            </button>
            <button
              onClick={() => toast("Use Interview Management to pick a slot for shortlisted candidates.", "info")}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" /> Schedule Interview
            </button>
            <button
              onClick={() => toast("Messenger ready for candidate outreach.", "info")}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Send Message
            </button>
          </div>
          <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} label="candidates" />
        </div>
      </div>

      <Modal
        open={Boolean(viewCandidate)}
        onClose={() => setViewCandidate(null)}
        title={viewCandidate?.full_name || "Candidate Resume"}
        subtitle={viewCandidate ? `${viewCandidate.college_name} • ${viewCandidate.department_code} • CGPA ${viewCandidate.cgpa}` : ""}
      >
        {viewCandidate && <CvPreviewCard cvData={viewCandidate.cv_data} />}
      </Modal>
    </div>
  );
}
