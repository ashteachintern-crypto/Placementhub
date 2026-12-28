"use client";

import React, { useEffect, useState } from "react";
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

const SECTION_TABS = [
  { key: "personal", label: "Personal Info", icon: <User className="w-4 h-4" /> },
  { key: "education", label: "Education", icon: <GraduationCap className="w-4 h-4" /> },
  { key: "skills", label: "Skills", icon: <Wrench className="w-4 h-4" /> },
  { key: "projects", label: "Projects", icon: <FolderGit2 className="w-4 h-4" /> },
  { key: "internship", label: "Internship", icon: <Briefcase className="w-4 h-4" /> },
  { key: "certifications", label: "Certifications", icon: <Award className="w-4 h-4" /> },
  { key: "achievements", label: "Achievements", icon: <Trophy className="w-4 h-4" /> },
  { key: "additional", label: "Additional Info", icon: <Info className="w-4 h-4" /> },
];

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
  const [completion, setCompletion] = useState(100);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [achInput, setAchInput] = useState("");

  useEffect(() => {
    apiFetch("/student/cv")
      .then((res) => {
        if (res.cvData) setCvData({ ...cvData, ...res.cvData });
        setCompletion(res.cvCompletion ?? 100);
        setSectionsConfig(res.institutionalCvSections || []);
      })
      .catch((e) => toast(e.message || "Failed to load CV", "error"));
  }, []);

  const saveAndNext = async () => {
    try {
      const res = await apiFetch<{ cvData: any; cvCompletion: number }>("/student/cv", {
        method: "PUT",
        body: JSON.stringify({ cvData }),
      });
      setCompletion(res.cvCompletion);
      toast("CV section saved!");
      const idx = SECTION_TABS.findIndex((t) => t.key === activeTab);
      if (idx < SECTION_TABS.length - 1) {
        setActiveTab(SECTION_TABS[idx + 1].key);
      }
    } catch (err: any) {
      toast(err.message || "Failed to save CV", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">Student Panel / My CV</div>
          <div className="flex items-center gap-2.5 mt-1">
            <FileText className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">My CV</h1>
          </div>
          <p className="text-sm text-slate-500">Build and manage your professional CV for placement opportunities.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 min-w-[200px]">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 mb-1">
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> CV Completion: {completion}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${completion}%` }} />
            </div>
          </div>
          <button
            onClick={() => setPreviewOpen(true)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4 text-blue-600" /> Preview CV
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>

      {/* Main 3-Column Builder Layout (students.pdf Page 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Section Tabs */}
        <div className="no-print lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-card p-3 space-y-1 h-fit">
          {SECTION_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                activeTab === tab.key
                  ? "bg-blue-50 text-blue-700 border border-blue-200"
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
        <div className="no-print lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4 h-fit">
          {activeTab === "personal" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-slate-900">Personal Information</h3>
              <p className="text-slate-500">Enter your basic details as per the college CV format.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    value={cvData.personal?.fullName || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, fullName: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    value={cvData.personal?.email || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, email: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile *</label>
                  <input
                    value={cvData.personal?.mobile || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, mobile: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    value={cvData.personal?.city || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, city: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    value={cvData.personal?.state || ""}
                    onChange={(e) => setCvData({ ...cvData, personal: { ...cvData.personal, state: e.target.value } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "education" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900">Education</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({
                      ...cvData,
                      education: [...(cvData.education || []), { qualification: "B.Tech", institute: "", year: "2026", score: "" }],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>
              {(cvData.education || []).map((ed: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Qualification"
                      value={ed.qualification}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, qualification: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      placeholder="Year"
                      value={ed.year}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, year: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      placeholder="Institute"
                      value={ed.institute}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, institute: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      placeholder="CGPA / %"
                      value={ed.score}
                      onChange={(e) => {
                        const next = [...cvData.education];
                        next[idx] = { ...ed, score: e.target.value };
                        setCvData({ ...cvData, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "skills" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-slate-900">Technical Skills</h3>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Add skill (e.g., TypeScript)..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!skillInput.trim()) return;
                    setCvData({ ...cvData, skills: [...(cvData.skills || []), skillInput.trim()] });
                    setSkillInput("");
                  }}
                  className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(cvData.skills || []).map((sk: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-medium">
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
                <h3 className="font-bold text-base text-slate-900">Projects</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, projects: [...(cvData.projects || []), { title: "", description: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                >
                  + Add Project
                </button>
              </div>
              {(cvData.projects || []).map((pr: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                  <input
                    placeholder="Project Title"
                    value={pr.title}
                    onChange={(e) => {
                      const next = [...cvData.projects];
                      next[idx] = { ...pr, title: e.target.value };
                      setCvData({ ...cvData, projects: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold"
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
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "internship" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900">Internships</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, internships: [...(cvData.internships || []), { role: "", company: "", duration: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                >
                  + Add Internship
                </button>
              </div>
              {(cvData.internships || []).map((it: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                  <input
                    placeholder="Role"
                    value={it.role}
                    onChange={(e) => {
                      const next = [...cvData.internships];
                      next[idx] = { ...it, role: e.target.value };
                      setCvData({ ...cvData, internships: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Company"
                      value={it.company}
                      onChange={(e) => {
                        const next = [...cvData.internships];
                        next[idx] = { ...it, company: e.target.value };
                        setCvData({ ...cvData, internships: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      placeholder="Duration"
                      value={it.duration}
                      onChange={(e) => {
                        const next = [...cvData.internships];
                        next[idx] = { ...it, duration: e.target.value };
                        setCvData({ ...cvData, internships: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "certifications" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900">Certifications</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCvData({ ...cvData, certifications: [...(cvData.certifications || []), { name: "", issuer: "" }] })
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                >
                  + Add Certification
                </button>
              </div>
              {(cvData.certifications || []).map((cert: any, idx: number) => (
                <div key={idx} className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Certification Name"
                    value={cert.name}
                    onChange={(e) => {
                      const next = [...cvData.certifications];
                      next[idx] = { ...cert, name: e.target.value };
                      setCvData({ ...cvData, certifications: next });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                  <input
                    placeholder="Issuer (e.g., NPTEL)"
                    value={cert.issuer}
                    onChange={(e) => {
                      const next = [...cvData.certifications];
                      next[idx] = { ...cert, issuer: e.target.value };
                      setCvData({ ...cvData, certifications: next });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "achievements" && (
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-base text-slate-900">Achievements</h3>
              <div className="flex gap-2">
                <input
                  value={achInput}
                  onChange={(e) => setAchInput(e.target.value)}
                  placeholder="Add an achievement..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!achInput.trim()) return;
                    setCvData({ ...cvData, achievements: [...(cvData.achievements || []), achInput.trim()] });
                    setAchInput("");
                  }}
                  className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold"
                >
                  Add
                </button>
              </div>
              <ul className="space-y-1.5">
                {(cvData.achievements || []).map((a: string, idx: number) => (
                  <li key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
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
              <h3 className="font-bold text-base text-slate-900">Additional Information</h3>
              <textarea
                rows={4}
                value={cvData.additionalInfo || ""}
                onChange={(e) => setCvData({ ...cvData, additionalInfo: e.target.value })}
                placeholder="Languages, relocation preferences, availability..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={saveAndNext}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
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
    </div>
  );
}
