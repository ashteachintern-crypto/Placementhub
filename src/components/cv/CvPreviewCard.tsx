"use client";

import React from "react";
import { Phone, Mail, MapPin, GraduationCap, Wrench, FolderGit2, Briefcase, Award, Trophy } from "lucide-react";

export function CvPreviewCard({
  cvData,
  sections,
}: {
  cvData: any;
  sections?: Array<{ key: string; title: string; enabled: boolean }>;
}) {
  const p = cvData?.personal || {};
  const isEnabled = (key: string) => {
    if (!sections || sections.length === 0) return true;
    const found = sections.find((s) => s.key === key);
    return found ? found.enabled : true;
  };
  const getTitle = (key: string, fallback: string) => {
    const found = sections?.find((s) => s.key === key);
    return found?.title || fallback;
  };

  return (
    <div className="bg-white rounded-[14px] border border-[#D8E3F0] p-4 sm:p-6 shadow-card text-[#14233B] space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 sm:gap-4 border-b border-[#D8E3F0] pb-4">
        <div className="min-w-0">
          <h3 className="text-[18px] sm:text-[19px] font-bold text-[#14233B] leading-tight">{p.fullName || "Student Name"}</h3>
          <div className="mt-2 space-y-1 text-[12.5px] sm:text-[13px] text-[#64748B]">
            {p.mobile && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0756D9] shrink-0" /> <span>{p.mobile}</span>
              </div>
            )}
            {p.email && (
              <div className="flex items-center gap-1.5 min-w-0">
                <Mail className="w-3.5 h-3.5 text-[#0756D9] shrink-0" /> <span className="break-all">{p.email}</span>
              </div>
            )}
            {(p.city || p.state) && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0756D9] shrink-0" /> <span>{[p.city, p.state, p.pincode].filter(Boolean).join(", ")}</span>
              </div>
            )}
          </div>
        </div>
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[12px] bg-[#DCEBFC] border border-[#D8E3F0] flex items-center justify-center text-base sm:text-lg font-bold text-[#082F63] shrink-0">
          {(p.fullName || "S").slice(0, 2).toUpperCase()}
        </div>
      </div>

      {/* Education */}
      {isEnabled("education") && Array.isArray(cvData?.education) && cvData.education.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#082F63] mb-2">
            <GraduationCap className="w-4 h-4 text-[#0756D9]" /> {getTitle("education", "Education")}
          </h4>
          <div className="overflow-x-auto rounded-[8px] border border-[#D8E3F0]">
            <table className="ph-cv-table w-full min-w-[330px] sm:min-w-0 text-[12px] sm:text-[13px]">
              <thead className="bg-[#EDF4FD] text-[#14233B]">
                <tr>
                  <th className="text-left px-2 sm:px-2.5 py-2 font-semibold">Qualification</th>
                  <th className="text-left px-2 sm:px-2.5 py-2 font-semibold">Institute</th>
                  <th className="text-left px-2 sm:px-2.5 py-2 font-semibold">Year</th>
                  <th className="text-left px-2 sm:px-2.5 py-2 font-semibold">CGPA / %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E3F0]/70">
                {cvData.education.map((ed: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-2 sm:px-2.5 py-1.5 font-medium text-[#14233B]">{ed.qualification || ed.degree || "—"}</td>
                    <td className="px-2 sm:px-2.5 py-1.5 text-[#64748B]">{ed.institute || ed.institution || "—"}</td>
                    <td className="px-2 sm:px-2.5 py-1.5 text-[#64748B]">{ed.year}</td>
                    <td className="px-2 sm:px-2.5 py-1.5 font-semibold text-[#14233B]">{ed.percentage || ed.cgpaOrPercent || ed.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Skills */}
      {isEnabled("skills") && Array.isArray(cvData?.skills) && cvData.skills.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#082F63] mb-2">
            <Wrench className="w-4 h-4 text-[#0756D9]" /> {getTitle("skills", "Technical Skills")}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {cvData.skills.map((skill: string, idx: number) => (
              <span key={idx} className="px-2.5 py-1 rounded-full bg-[#DCEBFC] text-[#0756D9] text-[12px] font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Projects */}
      {isEnabled("projects") && Array.isArray(cvData?.projects) && cvData.projects.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <FolderGit2 className="w-4 h-4" /> {getTitle("projects", "Projects")}
          </h4>
          <ul className="space-y-1.5 text-xs">
            {cvData.projects.map((proj: any, idx: number) => (
              <li key={idx}>
                <div className="font-semibold text-[#14233B]">• {proj.title}</div>
                {proj.description && <div className="text-slate-600 pl-3">{proj.description}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Internship */}
      {isEnabled("internship") && Array.isArray(cvData?.internships) && cvData.internships.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <Briefcase className="w-4 h-4" /> {getTitle("internship", "Internship / Work Experience")}
          </h4>
          <ul className="space-y-1.5 text-xs">
            {cvData.internships.map((it: any, idx: number) => (
              <li key={idx}>
                <div className="font-semibold text-[#14233B]">
                  • {it.role} – {it.company}
                </div>
                {it.duration && <div className="text-[#64748B] pl-3">{it.duration}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Certifications */}
      {isEnabled("certifications") && Array.isArray(cvData?.certifications) && cvData.certifications.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <Award className="w-4 h-4" /> {getTitle("certifications", "Certifications")}
          </h4>
          <ul className="space-y-1 text-xs text-slate-700">
            {cvData.certifications.map((cert: any, idx: number) => {
              const title = typeof cert === "string" ? cert : cert?.name || cert?.title || "";
              if (!title) return null;
              return (
                <li key={idx}>• {title}{cert?.issuer ? ` – ${cert.issuer}` : ""}</li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Achievements */}
      {isEnabled("achievements") && Array.isArray(cvData?.achievements) && cvData.achievements.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <Trophy className="w-4 h-4" /> {getTitle("achievements", "Achievements")}
          </h4>
          <ul className="space-y-1 text-xs text-slate-700">
            {cvData.achievements.map((a: string, idx: number) => (
              <li key={idx}>• {a}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Additional / Custom Institutional Sections */}
      {(sections || [])
        .filter(
          (s) =>
            s.enabled &&
            !["personal", "education", "skills", "projects", "certifications", "internship", "achievements"].includes(
              s.key
            ) &&
            (s.key === "additional"
              ? Boolean(cvData?.customSections?.[s.key] || cvData?.additionalInfo)
              : Boolean(cvData?.customSections?.[s.key]))
        )
        .map((sec) => (
          <div key={sec.key || sec.title}>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
              • {sec.title}
            </h4>
            <p className="text-xs text-[#64748B] pl-3 whitespace-pre-line">
              {sec.key === "additional"
                ? cvData?.customSections?.[sec.key] || cvData?.additionalInfo
                : cvData?.customSections?.[sec.key]}
            </p>
          </div>
        ))}
    </div>
  );
}
