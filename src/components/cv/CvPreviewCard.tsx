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

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm text-slate-800 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900">{p.fullName || "Student Name"}</h3>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            {p.mobile && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> {p.mobile}
              </div>
            )}
            {p.email && (
              <div className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {p.email}
              </div>
            )}
            {(p.city || p.state) && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {[p.city, p.state, p.pincode].filter(Boolean).join(", ")}
              </div>
            )}
          </div>
        </div>
        <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-lg font-bold text-blue-700 shrink-0">
          {(p.fullName || "S").slice(0, 2).toUpperCase()}
        </div>
      </div>

      {/* Education */}
      {isEnabled("education") && Array.isArray(cvData?.education) && cvData.education.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-2">
            <GraduationCap className="w-4 h-4" /> Education
          </h4>
          <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-2.5 py-1.5 font-semibold">Qualification</th>
                <th className="text-left px-2.5 py-1.5 font-semibold">Institute</th>
                <th className="text-left px-2.5 py-1.5 font-semibold">Year</th>
                <th className="text-left px-2.5 py-1.5 font-semibold">CGPA / %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cvData.education.map((ed: any, idx: number) => (
                <tr key={idx}>
                  <td className="px-2.5 py-1.5 font-medium">{ed.qualification}</td>
                  <td className="px-2.5 py-1.5 text-slate-600">{ed.institute}</td>
                  <td className="px-2.5 py-1.5 text-slate-600">{ed.year}</td>
                  <td className="px-2.5 py-1.5 font-semibold">{ed.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Skills */}
      {isEnabled("skills") && Array.isArray(cvData?.skills) && cvData.skills.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-2">
            <Wrench className="w-4 h-4" /> Technical Skills
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {cvData.skills.map((skill: string, idx: number) => (
              <span key={idx} className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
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
            <FolderGit2 className="w-4 h-4" /> Projects
          </h4>
          <ul className="space-y-1.5 text-xs">
            {cvData.projects.map((proj: any, idx: number) => (
              <li key={idx}>
                <div className="font-semibold text-slate-900">• {proj.title}</div>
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
            <Briefcase className="w-4 h-4" /> Internship / Work Experience
          </h4>
          <ul className="space-y-1.5 text-xs">
            {cvData.internships.map((it: any, idx: number) => (
              <li key={idx}>
                <div className="font-semibold text-slate-900">
                  • {it.role} – {it.company}
                </div>
                {it.duration && <div className="text-slate-500 pl-3">{it.duration}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Certifications */}
      {isEnabled("certifications") && Array.isArray(cvData?.certifications) && cvData.certifications.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <Award className="w-4 h-4" /> Certifications
          </h4>
          <ul className="space-y-1 text-xs text-slate-700">
            {cvData.certifications.map((cert: any, idx: number) => (
              <li key={idx}>• {cert.name}{cert.issuer ? ` – ${cert.issuer}` : ""}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Achievements */}
      {isEnabled("achievements") && Array.isArray(cvData?.achievements) && cvData.achievements.length > 0 && (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800 mb-1.5">
            <Trophy className="w-4 h-4" /> Achievements
          </h4>
          <ul className="space-y-1 text-xs text-slate-700">
            {cvData.achievements.map((a: string, idx: number) => (
              <li key={idx}>• {a}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
