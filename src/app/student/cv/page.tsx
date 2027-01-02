"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  User,
  GraduationCap,
  Wrench,
  FolderGit2,
  Briefcase,
  Award,
  Trophy,
  Info,
  Eye,
  Download,
  ArrowRight,
  Plus,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Modal, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

const DEFAULT_SECTION_TABS = [
  { key: "personal", label: "Personal Info", icon: <User className="w-4 h-4" /> },
  { key: "education", label: "Education", icon: <GraduationCap className="w-4 h-4" /> },
  { key: "skills", label: "Skills", icon: <Wrench className="w-4 h-4" /> },
  { key: "projects", label: "Projects", icon: <FolderGit2 className="w-4 h-4" /> },
  { key: "internship", label: "Internship", icon: <Briefcase className="w-4 h-4" /> },
  { key: "certifications", label: "Certifications", icon: <Award className="w-4 h-4" /> },
  { key: "achievements", label: "Achievements", icon: <Trophy className="w-4 h-4" /> },
  { key: "additional", label: "Additional Info", icon: <Info className="w-4 h-4" /> },
];

const ICON_BY_KEY: Record<string, React.ReactNode> = {
  personal: <User className="w-4 h-4" />,
  education: <GraduationCap className="w-4 h-4" />,
  skills: <Wrench className="w-4 h-4" />,
  projects: <FolderGit2 className="w-4 h-4" />,
  internship: <Briefcase className="w-4 h-4" />,
  certifications: <Award className="w-4 h-4" />,
  achievements: <Trophy className="w-4 h-4" />,
  additional: <Info className="w-4 h-4" />,
};

export default function StudentCvPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("personal");
  const [cvData, setCvData] = useState<any>({
    personal: {},
    education: [],
    skills: [],
    projects: [],
    internships: [],
    certifications: [],
    achievements: [],
    additionalInfo: "",
  });
  const [sectionsConfig, setSectionsConfig] = useState<any[]>([]);
  const [collegeTemplate, setCollegeTemplate] = useState<any>(null);
  const [collegeName, setCollegeName] = useState("");
  const [templatePreviewOpen, setTemplatePreviewOpen] = useState(false);
  const [completion, setCompletion] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [achInput, setAchInput] = useState("");

  const activeTabs = useMemo(() => {
    const enabled = (sectionsConfig || []).filter((s: any) => s && s.enabled !== false && (s.key || s.title));
    if (enabled.length === 0) return DEFAULT_SECTION_TABS;
    return enabled.map((s: any) => {
      const k = String(s.key || s.title || "").trim();
      return {
        key: k,
        label: String(s.title || k),
        icon: ICON_BY_KEY[k] || <FileText className="w-4 h-4" />,
      };
    });
  }, [sectionsConfig]);

  useEffect(() => {
    apiFetch("/student/cv")
      .then((res) => {
        if (res.cvData) setCvData((prev: any) => ({ ...prev, ...res.cvData }));
        setCompletion(res.cvCompletion ?? 0);
        setSectionsConfig(res.institutionalCvSections || []);
        setCollegeTemplate(res.institutionalCvTemplate || null);
        setCollegeName(res.student?.college_name || "");
      })
      .catch((e) => toast(e.message || "Failed to load CV", "error"));
  }, []);

  useEffect(() => {
    if (activeTabs.length > 0 && !activeTabs.some((t) => t.key === activeTab)) {
      setActiveTab(activeTabs[0].key);
    }
  }, [activeTabs, activeTab]);

  const saveAndNext = async () => {
    try {
      const res = await apiFetch<{ cvData: any; cvCompletion: number }>("/student/cv", {
        method: "PUT",
        body: JSON.stringify({ cvData }),
      });
      setCompletion(res.cvCompletion);
      toast("CV section saved!");
      const idx = activeTabs.findIndex((t) => t.key === activeTab);
      if (idx >= 0 && idx < activeTabs.length - 1) {
        setActiveTab(activeTabs[idx + 1].key);
      }
    } catch (err: any) {
      toast(err.message || "Failed to save CV", "error");
    }
  };

  const activeSectionMeta = activeTabs.find((t) => t.key === activeTab);
  const BUILTIN_KEYS = new Set([
    "personal",
    "education",
    "skills",
    "projects",
    "internship",
    "certifications",
    "achievements",
    "additional",
  ]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <div className="ph-breadcrumb">Student Panel / My CV</div>
          <div className="flex items-center gap-2 sm:gap-2.5 mt-1">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#0756D9]" />
            <h1 className="ph-page-title">My CV</h1>
          </div>
          <p className="text-[13px] sm:text-[14px] text-[#64748B] mt-1">Build and manage your professional CV for placement opportunities.</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="px-3.5 py-2 rounded-[12px] bg-white border border-[#D8E3F0] shadow-card flex-1 min-w-[165px] lg:min-w-[210px]">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#14233B] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>CV Completion: {completion}%</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#EAF3FF] overflow-hidden">
              <div className="h-full bg-[#16A34A] rounded-full transition-all" style={{ width: `${completion}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setPreviewOpen(true)}
              className="ph-btn-secondary px-3 sm:px-3.5 py-2 text-[13px]"
            >
              <Eye className="w-4 h-4 text-[#0756D9]" />
              <span className="sm:hidden">Preview</span>
              <span className="hidden sm:inline">Preview CV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="ph-btn-primary px-3 sm:px-4 py-2 text-[13px]"
            >
              <Download className="w-4 h-4" />
              <span className="sm:hidden">Download</span>
              <span className="hidden sm:inline">Download PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional College Resume Format Template Banner */}
      {collegeTemplate?.dataUrl && (
        <div className="no-print ph-card p-3.5 sm:p-4 bg-[#EDF4FD]/75 border-[#BFD7F8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[10px] bg-[#0756D9] text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-[#14233B] truncate">
                College Resume Format ({collegeName || "Your Institute"})
              </div>
              <div className="text-xs text-[#64748B] truncate">
                Uploaded format: <span className="font-medium text-[#14233B]">{collegeTemplate.fileName}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTemplatePreviewOpen(true)}
              className="ph-btn-secondary px-3 py-1.5 text-xs"
            >
              <Eye className="w-3.5 h-3.5 text-[#0756D9]" /> View Format
            </button>
            <a
              href={collegeTemplate.dataUrl}
              download={collegeTemplate.fileName}
              className="ph-btn-primary px-3 py-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Download Format
            </a>
          </div>
        </div>
      )}

      {/* Mobile Icon-Card Section Strip matching Institutional CV Sections */}
      <div className="no-print lg:hidden flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
        {activeTabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative min-w-[74px] flex-1 px-2 py-2.5 rounded-[12px] border flex flex-col items-center justify-center gap-1.5 transition shrink-0 ${
                active
                  ? "bg-[#0756D9] border-[#0756D9] text-white shadow-sm"
                  : "bg-white border-[#D8E3F0] text-[#14233B] hover:bg-[#EDF4FD]"
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center absolute top-1.5 right-1.5 ${active ? "bg-white text-[#16A34A]" : "text-[#16A34A]"}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
              <span className={active ? "text-white" : "text-[#0756D9]"}>{tab.icon}</span>
              <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">
                {tab.key === "additional" ? "More" : tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 3-Column Builder Layout (students.pdf Page 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Desktop Left Section Tabs */}
        <div className="no-print hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-3 space-y-1 h-fit">
          {activeTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                activeTab === tab.key
                  ? "bg-[#DCEBFC]/60 text-[#0756D9] border border-[#BFD7F8]"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {tab.icon}
                {tab.label}
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </button>
          ))}
        </div>

        {/* Center Editor */}
        <div className="no-print lg:col-span-5 bg-white rounded-[14px] border border-[#D8E3F0] shadow-card p-4 sm:p-5 space-y-4 h-fit">
          {activeTab === "personal" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <User className="w-5 h-5 text-[#0756D9] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-base text-[#14233B] leading-tight">Personal Information</h3>
                  <p className="text-[#64748B] mt-0.5">Enter your basic details as per the college CV format.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    value={cvData.personal?.fullName || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, fullName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    value={cvData.personal?.email || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, email: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile *</label>
                  <input
                    value={cvData.personal?.mobile || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, mobile: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    value={cvData.personal?.city || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, city: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    value={cvData.personal?.state || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, state: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "education" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-[#14233B]">Education</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({
                      ...cvData,
                      education: [...(cvData.education || []), { qualification: "", institute: "", year: "", score: "" }],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9] font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>
              {(cvData.education || []).map((ed: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-[#D8E3F0] space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      placeholder="Qualification"
                      value={ed.qualification}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, qualification: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                    <input
                      placeholder="Year"
                      value={ed.year}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, year: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                    <input
                      placeholder="Institute"
                      value={ed.institute}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, institute: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                    <input
                      placeholder="CGPA / %"
                      value={ed.score}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, score: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "skills" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-[#14233B]">Technical Skills</h3>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Add skill (e.g., TypeScript)..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#D8E3F0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!skillInput.trim()) return;
                    setCvData({ ...cvData, skills: [...(cvData.skills || []), skillInput.trim()] });
                    setSkillInput("");
                  }}
                  className="px-3 py-2 rounded-lg bg-[#0756D9] text-white font-semibold"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(cvData.skills || []).map((sk: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-blue-800 font-medium">
                    {sk}
                    <button
                      type="button"
                      onClick={() =>
                        setCvData({ ...cvData, skills: cvData.skills.filter((_: any, i: number) => i !== idx) })
                      }
                    >
                      <Trash2 className="w-3 h-3 text-rose-500" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeTab === "projects" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-[#14233B]">Projects</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, projects: [...(cvData.projects || []), { title: "", description: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9] font-semibold"
                >
                  + Add Project
                </button>
              </div>
              {(cvData.projects || []).map((pr: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-[#D8E3F0] space-y-2">
                  <input
                    placeholder="Project Title"
                    value={pr.title}
                    onChange={(e) => {
                      const next = [...cvData.projects];
                      next[idx] = { ...pr, title: e.target.value };
                      setCvData({ ...cvData, projects: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] font-semibold"
                  />
                  <textarea
                    rows={2}
                    placeholder="Project Description"
                    value={pr.description}
                    onChange={(e) => {
                      const next = [...cvData.projects];
                      next[idx] = { ...pr, description: e.target.value };
                      setCvData({ ...cvData, projects: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "internship" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-[#14233B]">Internships</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, internships: [...(cvData.internships || []), { role: "", company: "", duration: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9] font-semibold"
                >
                  + Add Internship
                </button>
              </div>
              {(cvData.internships || []).map((it: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-[#D8E3F0] space-y-2">
                  <input
                    placeholder="Role"
                    value={it.role}
                    onChange={(e) => {
                      const next = [...cvData.internships];
                      next[idx] = { ...it, role: e.target.value };
                      setCvData({ ...cvData, internships: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      placeholder="Company"
                      value={it.company}
                      onChange={(e) => {
                        const next = [...cvData.internships];
                        next[idx] = { ...it, company: e.target.value };
                        setCvData({ ...cvData, internships: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                    <input
                      placeholder="Duration"
                      value={it.duration}
                      onChange={(e) => {
                        const next = [...cvData.internships];
                        next[idx] = { ...it, duration: e.target.value };
                        setCvData({ ...cvData, internships: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "certifications" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-[#14233B]">Certifications</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, certifications: [...(cvData.certifications || []), { name: "", issuer: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9] font-semibold"
                >
                  + Add Certification
                </button>
              </div>
              {(cvData.certifications || []).map((cert: any, idx: number) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    placeholder="Certification Name"
                    value={cert.name}
                    onChange={(e) => {
                      const next = [...cvData.certifications];
                      next[idx] = { ...cert, name: e.target.value };
                      setCvData({ ...cvData, certifications: next });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                  />
                  <input
                    placeholder="Issuer (e.g., NPTEL)"
                    value={cert.issuer}
                    onChange={(e) => {
                      const next = [...cvData.certifications];
                      next[idx] = { ...cert, issuer: e.target.value };
                      setCvData({ ...cvData, certifications: next });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "achievements" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-[#14233B]">Achievements</h3>
              <div className="flex gap-2">
                <input
                  value={achInput}
                  onChange={(e) => setAchInput(e.target.value)}
                  placeholder="Add an achievement..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#D8E3F0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!achInput.trim()) return;
                    setCvData({ ...cvData, achievements: [...(cvData.achievements || []), achInput.trim()] });
                    setAchInput("");
                  }}
                  className="px-3 py-2 rounded-lg bg-[#0756D9] text-white font-semibold"
                >
                  Add
                </button>
              </div>
              <ul className="space-y-1.5">
                {(cvData.achievements || []).map((a: string, idx: number) => (
                  <li key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-[#D8E3F0]">
                    <span>{a}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCvData({ ...cvData, achievements: cvData.achievements.filter((_: any, i: number) => i !== idx) })
                      }
                      className="text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === "additional" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-[#14233B]">
                {activeSectionMeta?.label || "Additional Information"}
              </h3>
              <textarea
                rows={4}
                value={cvData.additionalInfo || ""}
                onChange={(e) => setCvData({ ...cvData, additionalInfo: e.target.value })}
                placeholder="Languages, relocation preferences, availability..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
          )}

          {!BUILTIN_KEYS.has(activeTab) && activeSectionMeta && (
            <div className="space-y-3 text-xs">
              <div>
                <h3 className="font-bold text-base text-[#14233B]">{activeSectionMeta.label}</h3>
                <p className="text-[#64748B] mt-0.5">
                  Required by your college&apos;s institutional CV format ({collegeName || "College"}).
                </p>
              </div>
              <textarea
                rows={5}
                value={cvData.customSections?.[activeSectionMeta.key] || ""}
                onChange={(e) =>
                  setCvData({
                    ...cvData,
                    customSections: {
                      ...(cvData.customSections || {}),
                      [activeSectionMeta.key]: e.target.value,
                    },
                  })
                }
                placeholder={`Enter your ${activeSectionMeta.label.toLowerCase()} details...`}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={saveAndNext}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              Save &amp; Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Live CV Preview */}
        <div className="lg:col-span-4 space-y-2">
          <div className="no-print text-xs font-bold text-slate-600">CV Preview</div>
          <CvPreviewCard cvData={cvData} sections={sectionsConfig} />
        </div>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Institutional CV Preview" maxWidth="max-w-3xl">
        <CvPreviewCard cvData={cvData} sections={sectionsConfig} />
      </Modal>

      <Modal
        open={templatePreviewOpen}
        onClose={() => setTemplatePreviewOpen(false)}
        title={`College Resume Format – ${collegeTemplate?.fileName || "Template"}`}
        maxWidth="max-w-3xl"
      >
        {collegeTemplate?.dataUrl && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0]">
              <span className="font-semibold text-[#14233B]">{collegeName} • {collegeTemplate.fileName}</span>
              <a
                href={collegeTemplate.dataUrl}
                download={collegeTemplate.fileName}
                className="ph-btn-primary px-3.5 py-1.5 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            </div>
            {String(collegeTemplate.mimeType || "").includes("pdf") ||
            String(collegeTemplate.fileName || "").toLowerCase().endsWith(".pdf") ? (
              <iframe
                src={collegeTemplate.dataUrl}
                title={collegeTemplate.fileName}
                className="w-full h-[65vh] rounded-xl border border-[#D8E3F0] bg-white"
              />
            ) : String(collegeTemplate.mimeType || "").startsWith("image/") ? (
              <img
                src={collegeTemplate.dataUrl}
                alt={collegeTemplate.fileName}
                className="max-h-[65vh] w-full object-contain rounded-xl border border-[#D8E3F0] bg-white"
              />
            ) : (
              <div className="p-8 rounded-xl border border-[#D8E3F0] text-center text-[#64748B]">
                Click <strong>Download</strong> above to view this resume format in Microsoft Word / Docs.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
