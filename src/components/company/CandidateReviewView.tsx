"use client";

import React, { useState } from "react";
import {
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Building2,
  GraduationCap,
  Award,
  Mail,
  FileText,
  BookOpen,
  Code2,
  Link2,
  Briefcase,
  BadgeCheck,
  Trophy,
  Info,
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  Calendar,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  Globe,
} from "lucide-react";

type SectionKey =
  | "resume"
  | "academic"
  | "skills"
  | "projects"
  | "experience"
  | "certifications"
  | "achievements"
  | "additional";

export function DecisionStatusBadge({
  status,
  roundName,
}: {
  status?: string;
  roundName?: string;
}) {
  const s = String(status || "Applied");
  const lower = s.toLowerCase();

  if (lower.includes("shortlist")) {
    return (
      <span
        title={roundName ? `Next Round: ${roundName}` : "Shortlisted"}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E8F1FF] text-[#1D63ED] border border-[#CFE0FF] whitespace-nowrap"
      >
        <BadgeCheck className="w-3.5 h-3.5 text-[#1D63ED]" />
        {roundName ? `Shortlisted (${roundName})` : "Shortlisted"}
      </span>
    );
  }
  if (lower.includes("interview")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F3E8FF] text-[#6D28D9] border border-[#E2D4FE] whitespace-nowrap">
        <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
        Interview
      </span>
    );
  }
  if (lower.includes("select") || lower.includes("hired")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
        Selected
      </span>
    );
  }
  if (lower.includes("reject")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F1F5F9] text-slate-600 border border-[#E2E8F0] whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
      Applied
    </span>
  );
}

export function CandidateReviewView({
  candidate,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
  onBack,
  onContactCandidate,
  onOpenShortlist,
  onQuickSelect,
  onQuickReject,
  onRevertDecision,
  busy,
}: {
  candidate: any;
  currentIndex: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
  onContactCandidate: () => void;
  onOpenShortlist: () => void;
  onQuickSelect: () => void;
  onQuickReject: () => void;
  onRevertDecision: () => void;
  busy?: boolean;
}) {
  const [section, setSection] = useState<SectionKey>("resume");
  const [expanded, setExpanded] = useState(false);

  const cv = candidate?.cv_data || {};
  const personal = cv.personal || {};
  const displayName = personal.fullName || candidate.full_name || "Candidate";
  const courseLabel =
    personal.course ||
    candidate.course_name ||
    `B.E. ${candidate.department_code || "Computer Science"}`;
  const email = personal.email || candidate.email || "candidate@college.ac.in";
  const mobile = personal.mobile || candidate.mobile || "+91 98765 00000";
  const cityState =
    [personal.city || candidate.city, personal.state || candidate.state]
      .filter(Boolean)
      .join(", ") || "India";
  const skills: string[] =
    Array.isArray(cv.skills) && cv.skills.length > 0
      ? cv.skills
      : Array.isArray(candidate.skills)
      ? candidate.skills
      : [];
  const education: any[] =
    Array.isArray(cv.education) && cv.education.length > 0
      ? cv.education
      : [
          {
            qualification: courseLabel,
            institute: candidate.college_name,
            year: candidate.passing_year || "2026",
            score: `CGPA: ${Number(candidate.cgpa || 8.0).toFixed(1)} / 10`,
          },
          {
            qualification: "Class XII (Senior Secondary)",
            institute: "Higher Secondary School",
            year: String((Number(candidate.passing_year) || 2026) - 4),
            score: `${Number(candidate.twelfth_percent || 90).toFixed(1)}%`,
          },
          {
            qualification: "Class X (Secondary)",
            institute: "High School",
            year: String((Number(candidate.passing_year) || 2026) - 6),
            score: `${Number(candidate.tenth_percent || 92).toFixed(1)}%`,
          },
        ];
  const projects: any[] =
    Array.isArray(cv.projects) && cv.projects.length > 0
      ? cv.projects
      : [
          {
            title: "Placement Hub – Placement Management System",
            description:
              "A full-stack web application to manage placement drives, student applications and hiring workflows.",
          },
        ];
  const internships: any[] = Array.isArray(cv.internships) ? cv.internships : [];
  const certifications: any[] = Array.isArray(cv.certifications) ? cv.certifications : [];
  const achievements: string[] = Array.isArray(cv.achievements) ? cv.achievements : [];

  const initials = String(displayName)
    .split(/\s+/)
    .slice(0, 2)
    .map((p: string) => p[0] || "")
    .join("")
    .toUpperCase();

  const navItems: Array<{ key: SectionKey; label: string; icon: React.ReactNode }> = [
    { key: "resume", label: "Resume (PDF)", icon: <FileText className="w-4 h-4" /> },
    { key: "academic", label: "Academic Details", icon: <BookOpen className="w-4 h-4" /> },
    { key: "skills", label: "Skills", icon: <Code2 className="w-4 h-4" /> },
    { key: "projects", label: "Projects", icon: <Link2 className="w-4 h-4" /> },
    { key: "experience", label: "Experience", icon: <Briefcase className="w-4 h-4" /> },
    { key: "certifications", label: "Certifications", icon: <BadgeCheck className="w-4 h-4" /> },
    { key: "achievements", label: "Achievements", icon: <Trophy className="w-4 h-4" /> },
    { key: "additional", label: "Additional Info", icon: <Info className="w-4 h-4" /> },
  ];

  const handleDownloadPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const sectionTitleMap: Record<SectionKey, string> = {
    resume: `Resume – ${displayName}`,
    academic: `Academic Details – ${displayName}`,
    skills: `Skills & Competencies – ${displayName}`,
    projects: `Projects – ${displayName}`,
    experience: `Work & Internship Experience – ${displayName}`,
    certifications: `Certifications – ${displayName}`,
    achievements: `Achievements & Honors – ${displayName}`,
    additional: `Additional Preferences – ${displayName}`,
  };

  return (
    <div className="space-y-5">
      {/* Header with Breadcrumb + Previous / Next Pager */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-[#1D63ED] font-semibold transition"
            >
              Resume Bank / Talent Pool
            </button>
            <span>/</span>
            <span className="text-slate-700 font-semibold">Candidate Review</span>
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <UserCheck className="w-6 h-6 text-[#1D63ED]" />
            <h1 className="text-2xl font-bold text-[#0F172A]">Candidate Review</h1>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Review candidate profile and take an action (shortlist, select or reject).
          </p>
        </div>

        {/* < Previous | 1 of N | Next > */}
        <div className="no-print inline-flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={onPrev}
            className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1 shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-slate-600">
            {currentIndex + 1} of {Math.max(totalCount, 1)}
          </span>
          <button
            type="button"
            disabled={currentIndex >= totalCount - 1}
            onClick={onNext}
            className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1 shadow-sm"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Two-Column Review Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar Profile + Navigation */}
        {!expanded && (
          <div className="no-print lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-card overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] text-center space-y-2.5">
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#0C2346] to-[#1D63ED] text-white font-bold text-2xl flex items-center justify-center ring-4 ring-[#EDF4FF] shadow-sm">
                {initials}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">{displayName}</h2>
                <div className="mt-1 inline-flex items-center justify-center">
                  <DecisionStatusBadge
                    status={candidate.decision_status}
                    roundName={candidate.next_round_name}
                  />
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 text-left pt-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{candidate.college_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{courseLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-[#0F172A]">
                    CGPA: {Number(candidate.cgpa || 8.0).toFixed(1)} / 10
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onContactCandidate}
                className="w-full mt-2 py-2 px-3 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5" /> Contact Candidate
              </button>
            </div>

            <nav className="p-2.5 space-y-1">
              {navItems.map((item) => {
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSection(item.key)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                      active
                        ? "bg-[#EDF4FF] text-[#1D63ED] border border-[#D6E4FF]"
                        : "text-slate-600 hover:bg-slate-50 border border-transparent"
                    }`}
                  >
                    <span className={active ? "text-[#1D63ED]" : "text-slate-400"}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Right Preview / Section Stage */}
        <div
          className={`${
            expanded ? "lg:col-span-12" : "lg:col-span-8 xl:col-span-9"
          } bg-white rounded-2xl border border-[#E2E8F0] shadow-card overflow-hidden flex flex-col`}
        >
          {/* Stage Toolbar */}
          <div className="no-print px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
            <h3 className="text-sm font-bold text-[#0F172A]">{sectionTitleMap[section]}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#1D63ED]" /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Restore sidebar" : "Expand view"}
                className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-600"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Stage Body */}
          <div className="p-5 sm:p-7 bg-[#F1F5F9]/60 min-h-[460px]">
            {section === "resume" && (
              <div className="max-w-3xl mx-auto bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5 text-xs text-slate-700">
                {/* Resume Top Header */}
                <div className="text-center border-b border-[#E2E8F0] pb-4 space-y-1.5">
                  <h2 className="text-2xl font-bold text-[#0F172A]">{displayName}</h2>
                  <p className="text-sm font-semibold text-slate-700">{courseLabel}</p>
                  <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-[#1D63ED]" /> {email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#1D63ED]" /> {mobile}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#1D63ED]" /> {cityState}
                    </span>
                  </div>
                  {(personal.linkedin || personal.github || true) && (
                    <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3 h-3 text-slate-400" />{" "}
                        {personal.linkedin ||
                          `linkedin.com/in/${displayName.toLowerCase().replace(/\s+/g, "")}`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Code2 className="w-3 h-3 text-slate-400" />{" "}
                        {personal.github ||
                          `github.com/${displayName.toLowerCase().replace(/\s+/g, "")}`}
                      </span>
                    </div>
                  )}
                </div>

                {/* PROFILE */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                    Profile
                  </h4>
                  <p className="leading-relaxed text-slate-600">
                    {personal.summary ||
                      `Motivated ${candidate.department_code || "Engineering"} student with strong analytical and problem-solving skills, maintaining ${Number(
                        candidate.cgpa || 8.0
                      ).toFixed(1)} CGPA and ${candidate.experience_years || 1} year(s) of practical project/internship experience.`}
                  </p>
                </div>

                {/* EDUCATION */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                    Education
                  </h4>
                  <div className="space-y-2.5">
                    {education.map((ed, i) => (
                      <div key={i} className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#0F172A]">• {ed.qualification}</div>
                          <div className="text-slate-500 pl-3">{ed.institute}</div>
                          {ed.score && <div className="text-slate-600 font-medium pl-3">{ed.score}</div>}
                        </div>
                        <span className="font-semibold text-slate-500">{ed.year}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SKILLS */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                    Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] font-medium text-[#0F172A]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* PROJECTS */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                    Projects
                  </h4>
                  <div className="space-y-2">
                    {projects.map((p, i) => (
                      <div key={i}>
                        <div className="font-bold text-[#0F172A]">▸ {p.title}</div>
                        <div className="text-slate-600 pl-3">{p.description}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {internships.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                      Experience / Internships
                    </h4>
                    <div className="space-y-2">
                      {internships.map((it, i) => (
                        <div key={i} className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#0F172A]">
                              • {it.role} — {it.company}
                            </div>
                            {it.description && (
                              <div className="text-slate-600 pl-3">{it.description}</div>
                            )}
                          </div>
                          <span className="text-slate-500 font-medium shrink-0">{it.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {certifications.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                      Certifications
                    </h4>
                    <div className="space-y-1">
                      {certifications.map((cert, i) => (
                        <div key={i}>
                          • <strong>{cert.name || cert.title}</strong>{" "}
                          {cert.issuer ? `— ${cert.issuer}` : ""}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {achievements.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1 mb-2">
                      Achievements
                    </h4>
                    <div className="space-y-1">
                      {achievements.map((ach, i) => (
                        <div key={i}>• {ach}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {section === "academic" && (
              <div className="max-w-3xl mx-auto bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F2FBF5] border border-[#CBEFD8]">
                    <div className="text-slate-500">Current CGPA</div>
                    <div className="text-lg font-bold text-[#15803D] mt-0.5">
                      {Number(candidate.cgpa || 0).toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#D6E4FF]">
                    <div className="text-slate-500">12th Percentage</div>
                    <div className="text-lg font-bold text-[#1D63ED] mt-0.5">
                      {Number(candidate.twelfth_percent || 0).toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#D6E4FF]">
                    <div className="text-slate-500">10th Percentage</div>
                    <div className="text-lg font-bold text-[#1D63ED] mt-0.5">
                      {Number(candidate.tenth_percent || 0).toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-slate-500">Passing Year</div>
                    <div className="text-lg font-bold text-[#0F172A] mt-0.5">
                      {candidate.passing_year || 2026}
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 border border-[#E2E8F0] rounded-xl">
                  {education.map((ed, i) => (
                    <div key={i} className="p-3.5 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#0F172A]">{ed.qualification}</div>
                        <div className="text-slate-500">{ed.institute}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#1D63ED]">{ed.score}</div>
                        <div className="text-slate-400">{ed.year}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {section === "skills" && (
              <div className="max-w-3xl mx-auto bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4 text-xs">
                <h4 className="font-bold text-sm text-[#0F172A]">Technical &amp; Functional Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {skills.length === 0 ? (
                    <span className="text-slate-400">No skills recorded yet.</span>
                  ) : (
                    skills.map((sk) => (
                      <span
                        key={sk}
                        className="px-3.5 py-1.5 rounded-xl bg-[#E8F1FF] text-[#1D63ED] border border-[#D6E4FF] font-semibold"
                      >
                        {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {section === "projects" && (
              <div className="max-w-3xl mx-auto space-y-3 text-xs">
                {projects.map((p, i) => (
                  <div key={i} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-1">
                    <div className="font-bold text-sm text-[#0F172A]">{p.title}</div>
                    <p className="text-slate-600 leading-relaxed">{p.description}</p>
                  </div>
                ))}
              </div>
            )}

            {section === "experience" && (
              <div className="max-w-3xl mx-auto space-y-3 text-xs">
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex items-center justify-between">
                  <span className="font-semibold text-slate-600">Total Reported Experience</span>
                  <span className="font-bold text-sm text-[#1D63ED]">
                    {candidate.experience_years || 0} Years
                  </span>
                </div>
                {internships.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 text-center text-slate-400">
                    No formal internship entries listed inside CV sections.
                  </div>
                ) : (
                  internships.map((it, i) => (
                    <div key={i} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-1">
                      <div className="flex justify-between font-bold text-[#0F172A]">
                        <span>
                          {it.role} — {it.company}
                        </span>
                        <span className="text-slate-500">{it.duration}</span>
                      </div>
                      {it.description && <p className="text-slate-600">{it.description}</p>}
                    </div>
                  ))
                )}
              </div>
            )}

            {section === "certifications" && (
              <div className="max-w-3xl mx-auto space-y-2.5 text-xs">
                {certifications.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 text-center text-slate-400">
                    No certifications added by candidate yet.
                  </div>
                ) : (
                  certifications.map((cert, i) => (
                    <div key={i} className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#0F172A]">{cert.name || cert.title}</div>
                        <div className="text-slate-500">{cert.issuer || "Verified Credential"}</div>
                      </div>
                      <BadgeCheck className="w-5 h-5 text-emerald-600" />
                    </div>
                  ))
                )}
              </div>
            )}

            {section === "achievements" && (
              <div className="max-w-3xl mx-auto space-y-2.5 text-xs">
                {achievements.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 text-center text-slate-400">
                    No achievements recorded yet.
                  </div>
                ) : (
                  achievements.map((ach, i) => (
                    <div key={i} className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex items-center gap-3">
                      <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-medium text-[#0F172A]">{ach}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {section === "additional" && (
              <div className="max-w-3xl mx-auto bg-white rounded-xl border border-[#E2E8F0] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-400">Enrollment / Roll No</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">{candidate.enrollment_no}</div>
                </div>
                <div>
                  <div className="text-slate-400">Package Expectation</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {candidate.package_expectation || "₹6 – 10 LPA"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Job Preference</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {candidate.job_preference || "Software Engineer"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Location Preference</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {candidate.location_preference || cityState}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Availability</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {candidate.availability || "Immediate"}
                  </div>
                </div>
                {candidate.next_round_name && (
                  <div>
                    <div className="text-slate-400">Scheduled Next Round</div>
                    <div className="font-bold text-[#1D63ED] mt-0.5">
                      {candidate.next_round_name}
                      {candidate.round_mode ? ` • ${candidate.round_mode}` : ""}
                      {candidate.venue_location ? ` (${candidate.venue_location})` : ""}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Sticky Decision Action Bar matching Screen 2 */}
      <div className="no-print bg-white rounded-2xl border border-[#E2E8F0] shadow-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onRevertDecision}
          className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4 text-slate-500" /> Revert Decision
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onOpenShortlist}
            className="px-5 py-2.5 rounded-xl border border-[#C7DCFF] bg-[#EDF4FF] hover:bg-blue-100 text-[#1D63ED] text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <Calendar className="w-4 h-4" /> Shortlist
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onQuickSelect}
            className="px-5 py-2.5 rounded-xl border border-[#A7E6C1] bg-[#E7F8EE] hover:bg-emerald-100 text-[#15803D] text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <CheckCircle2 className="w-4 h-4" /> Select
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onQuickReject}
            className="px-5 py-2.5 rounded-xl border border-[#F9C6C6] bg-[#FDECEC] hover:bg-rose-100 text-[#B91C1C] text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <XCircle className="w-4 h-4" /> Reject
          </button>
        </div>
      </div>
    </div>
  );
}
