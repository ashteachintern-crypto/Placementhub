"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Briefcase,
  FileText,
  CheckCircle2,
  Calendar,
  Send,
  Info,
  Clock,
  Star,
  Upload,
  Eye,
  ChevronRight,
  Search,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { KpiCard, Modal, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function StudentCollegePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [dashboard, setDashboard] = useState<any>(null);
  const [statusTab, setStatusTab] = useState("Applied");

  // Request to Join College form (students.pdf Pages 1 & 3 — College Name OR Generated Code + C.V also!)
  const [studentName, setStudentName] = useState("");
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [departmentCode, setDepartmentCode] = useState("CSE");
  const [courseName, setCourseName] = useState("B.Tech (2026)");
  const [admissionYear, setAdmissionYear] = useState("2022");
  const [semester, setSemester] = useState("7th Semester");
  const [collegeQuery, setCollegeQuery] = useState("");
  const [lookupColleges, setLookupColleges] = useState<any[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<any>(null);
  const [includeBuiltCv, setIncludeBuiltCv] = useState(true);
  const [uploadedCvName, setUploadedCvName] = useState("");
  const [showCvPreview, setShowCvPreview] = useState(false);
  const [customDetails, setCustomDetails] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/student/college-dashboard");
      setDashboard(res);
      if (res.student) {
        setStudentName((prev) => prev || res.student.full_name || "");
      }
    } catch (err: any) {
      toast(err.message || "Failed to load college dashboard", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  // Live lookup by College Name OR Generated College Code!
  useEffect(() => {
    const t = setTimeout(() => {
      apiFetch<{ colleges: any[] }>(`/student/colleges/lookup?q=${encodeURIComponent(collegeQuery)}`)
        .then((res) => {
          setLookupColleges(res.colleges || []);
          const exact = (res.colleges || []).find(
            (c) =>
              c.college_code.toLowerCase() === collegeQuery.trim().toLowerCase() ||
              c.college_name.toLowerCase() === collegeQuery.trim().toLowerCase()
          );
          if (exact) setSelectedCollege(exact);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [collegeQuery]);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ joinRequest: any; matchedCollege: any }>("/student/college-request", {
        method: "POST",
        body: JSON.stringify({
          collegeQuery: selectedCollege?.college_code || collegeQuery,
          collegeId: selectedCollege?.id,
          studentName,
          enrollmentNo,
          departmentCode,
          courseName,
          admissionYear: Number(admissionYear),
          semester,
          customDetails,
          includeBuiltCv,
          cvFileName: uploadedCvName || undefined,
        }),
      });
      toast(`Request sent to ${res.matchedCollege.college_name} (${res.matchedCollege.college_code}) with CV!`);
      await refreshUser();
      load();
    } catch (err: any) {
      toast(err.message || "Failed to submit join request", "error");
    }
  };

  const handleApplyJob = async (prId: number) => {
    try {
      await apiFetch(`/student/jobs/${prId}/apply`, { method: "POST" });
      toast("Applied successfully!");
      load();
    } catch (err: any) {
      toast(err.message || "Could not apply", "error");
    }
  };

  if (!dashboard) return <div className="p-8 text-sm text-slate-400">Loading college space...</div>;

  /* ---------------- NOT CONNECTED VIEW (students.pdf Pages 1 & 3) ---------------- */
  if (!dashboard.connected) {
    const req = dashboard.latestJoinRequest;
    return (
      <div className="space-y-6 max-w-4xl">
        <div>
          <div className="text-xs font-medium text-slate-500">Student Panel / College Placement</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">College / Institute</h1>
          <p className="text-sm text-slate-500">
            Connect with your college using its College Name or generated College Code to access placement opportunities and attach your CV.
          </p>
        </div>

        {/* Status Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900">College not connected yet</div>
              <div className="text-xs text-slate-500">
                Enter your College Name or College Code generated by your institution (try <code className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold">ABCIT001</code>).
              </div>
            </div>
          </div>
          {req && <StatusBadge status={req.status} />}
        </div>

        {/* Request to Join College Form (with College Name or Code + C.V also!) */}
        <form onSubmit={handleJoinSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Request to Join College</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Send your details, college code/name, and CV to your college/institute for verification.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
              <input
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Enrollment / Roll Number *</label>
              <input
                required
                value={enrollmentNo}
                onChange={(e) => setEnrollmentNo(e.target.value)}
                placeholder="e.g., 2024CSE0088"
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department / Course *</label>
              <select
                value={departmentCode}
                onChange={(e) => setDepartmentCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="CSE">Computer Science &amp; Engineering (CSE)</option>
                <option value="IT">Information Technology (IT)</option>
                <option value="ECE">Electronics &amp; Communication (ECE)</option>
                <option value="ME">Mechanical Engineering (ME)</option>
                <option value="CE">Civil Engineering (CE)</option>
                <option value="Finance">Finance &amp; Management</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Admission Year *</label>
              <select
                value={admissionYear}
                onChange={(e) => setAdmissionYear(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
              >
                <option>2022</option>
                <option>2023</option>
                <option>2024</option>
                <option>2025</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Semester *</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
              >
                <option>7th Semester</option>
                <option>8th Semester</option>
                <option>5th Semester</option>
                <option>6th Semester</option>
              </select>
            </div>

            {/* College Name or Code generated by us (students.pdf Page 3 annotation!) */}
            <div className="relative">
              <label className="block font-semibold text-slate-700 mb-1">
                College Name or College Code (Generated by College) *
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={collegeQuery}
                  onChange={(e) => {
                    setCollegeQuery(e.target.value);
                    setSelectedCollege(null);
                  }}
                  placeholder="Enter College Code (e.g. ABCIT001) or Name"
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              {lookupColleges.length > 0 && !selectedCollege && (
                <div className="mt-1.5 border border-slate-200 rounded-xl bg-white shadow-lg max-h-40 overflow-y-auto divide-y divide-slate-100">
                  {lookupColleges.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setSelectedCollege(c);
                        setCollegeQuery(`${c.college_name} (${c.college_code})`);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-800">{c.college_name}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">
                        {c.college_code}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {selectedCollege && (
                <div className="mt-1.5 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Matched: {selectedCollege.college_name} ({selectedCollege.college_code})
                </div>
              )}
            </div>
          </div>

          {/* C.V also section (students.pdf Page 3 annotation!) */}
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <FileText className="w-4 h-4 text-blue-600" />
                Attach / Include Your CV with College Request
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCvPreview(true)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview My CV
                </button>
                <Link href="/student/cv" className="text-xs text-blue-700 font-semibold hover:underline">
                  Edit My CV →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 p-3 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBuiltCv}
                  onChange={(e) => setIncludeBuiltCv(e.target.checked)}
                />
                <span>Include my built Placement Hub CV ({dashboard.student?.cv_completion ?? 80}% complete)</span>
              </label>

              <label className="flex items-center justify-between gap-2 p-3 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-slate-50">
                <span className="inline-flex items-center gap-1.5 text-slate-700 truncate">
                  <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                  {uploadedCvName || "Upload PDF Resume (Optional)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setUploadedCvName(f.name);
                  }}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Send className="w-4 h-4" /> Submit Request
            </button>
          </div>
        </form>

        {/* How it works + Request Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50/70 rounded-2xl border border-blue-100 p-5 text-xs space-y-2 text-slate-700">
            <div className="font-bold text-sm text-blue-900 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600" /> How it works?
            </div>
            <ul className="list-disc pl-5 space-y-1">
              <li>Enter your College Name or the unique College Code generated by your placement cell.</li>
              <li>Attach or include your CV so the college admin can verify your academic profile &amp; resume together.</li>
              <li>Once accepted, you get instant access to job drives, meetings, schedules, and feedback.</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-2 text-xs">
            <div className="font-bold text-sm text-slate-900">Request Status</div>
            {!req ? (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <Clock className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="font-semibold text-slate-800">No request submitted</div>
                  <div className="text-slate-500">You have not sent any college request yet.</div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{req.college_name} ({req.college_code})</span>
                  <StatusBadge status={req.status} />
                </div>
                <div className="text-slate-600">Roll No: {req.enrollment_no} • CV: {req.cv_file_name || "Included"}</div>
                {req.status === "Rejected" && req.rejection_reason && (
                  <div className="text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">
                    Reason: {req.rejection_reason} — Correct your details above and resubmit.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <Modal open={showCvPreview} onClose={() => setShowCvPreview(false)} title="My CV Preview">
          <CvPreviewCard cvData={dashboard.student?.cv_data} />
        </Modal>
      </div>
    );
  }

  /* ---------------- CONNECTED COLLEGE DASHBOARD (students.pdf Page 2) ---------------- */
  const s = dashboard.student;
  const kpis = dashboard.kpis || {};
  const statusApps = (dashboard.applications || []).filter((a: any) => {
    if (statusTab === "Selected") return a.status === "Hired";
    if (statusTab === "Interview") return a.status === "Interview Scheduled";
    return a.status === statusTab;
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-slate-500">Student Panel / College Placement</div>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">College / Institute</h1>
        <p className="text-sm text-slate-500">Your connected college placement space.</p>
      </div>

      {/* Connected College Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-xs flex flex-col items-center justify-center shrink-0">
            <Building2 className="w-6 h-6 mb-0.5" />
            {s.college_code}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{s.college_name}</h2>
            <div className="text-xs text-slate-600 mt-0.5">{s.department_code} • {s.course_name}</div>
            <div className="text-xs text-slate-500">Enrollment ID: {s.enrollment_no}</div>
          </div>
        </div>
        <StatusBadge status="Connected / Verified" />
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard icon={<Briefcase className="w-5 h-5" />} value={kpis.activeOffers ?? 0} label="Active Offers" tone="blue" />
        <KpiCard icon={<FileText className="w-5 h-5" />} value={kpis.applied ?? 0} label="Applied" tone="purple" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="amber" />
        <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.upcomingInterviews ?? 0} label="Upcoming Interviews" tone="green" />
      </div>

      {/* Placement Opportunities */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Placement Opportunities</h3>
          <Link href="/student/jobs" className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-0.5">
            View All <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-2.5">
          {(dashboard.opportunities || []).slice(0, 3).map((opp: any) => (
            <div key={opp.id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center">
                  {opp.short_code || opp.company_name.slice(0, 1)}
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">{opp.job_title}</div>
                  <div className="text-xs text-slate-600">{opp.company_name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {opp.min_qualifications} • {opp.package_ctc}
                  </div>
                </div>
              </div>
              {opp.already_applied ? (
                <StatusBadge status="Applied" />
              ) : (
                <button
                  onClick={() => handleApplyJob(opp.id)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  View &amp; Apply
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* My Placement Status + College Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">My Placement Status</h3>
            <Link href="/student/applications" className="text-xs text-blue-600 font-semibold hover:underline">
              View All Applications &gt;
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Applied", "Shortlisted", "Interview", "Selected", "Rejected"].map((t) => (
              <button
                key={t}
                onClick={() => setStatusTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  statusTab === t ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {statusApps.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No applications in {statusTab} status.</p>
            ) : (
              statusApps.map((a: any) => (
                <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{a.company_name}</div>
                    <div className="text-slate-500">{a.role_applied} • {a.package_ctc}</div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3 h-fit">
          <h3 className="font-bold text-slate-900">College Support</h3>
          <Link
            href="/student/feedback"
            className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-lg bg-blue-50 text-blue-600"><Star className="w-4 h-4" /></span>
              <div>
                <div className="font-bold text-xs text-slate-900">My Feedback</div>
                <div className="text-[11px] text-slate-500">Submit assigned interview &amp; training forms</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>
    </div>
  );
}
