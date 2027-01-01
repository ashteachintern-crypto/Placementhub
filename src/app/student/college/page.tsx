"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Plus,
  MessageSquare,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { KpiCard, Modal, StatusBadge, useConfirm, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

const DEFAULT_DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering (CSE)" },
  { code: "IT", name: "Information Technology (IT)" },
  { code: "ECE", name: "Electronics & Communication (ECE)" },
  { code: "ME", name: "Mechanical Engineering (ME)" },
  { code: "CE", name: "Civil Engineering (CE)" },
  { code: "Finance", name: "Finance & Management" },
];

export default function StudentCollegePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();
  const formRef = useRef<HTMLFormElement | null>(null);
  const enrollmentInputRef = useRef<HTMLInputElement | null>(null);

  const [dashboard, setDashboard] = useState<any>(null);
  const [statusTab, setStatusTab] = useState("Applied");
  const [detailOpp, setDetailOpp] = useState<any>(null);

  // Request to Join College form (students.pdf Pages 1 & 3 + screenshot alignment)
  const [studentName, setStudentName] = useState("");
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [admissionYear, setAdmissionYear] = useState("");
  const [collegeQuery, setCollegeQuery] = useState("");
  const [lookupColleges, setLookupColleges] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState<any>(null);
  const [includeBuiltCv, setIncludeBuiltCv] = useState(true);
  const [uploadedCvName, setUploadedCvName] = useState("");
  const [showCvPreview, setShowCvPreview] = useState(false);
  const [customDetails, setCustomDetails] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/student/college-dashboard");
      setDashboard(res);
      if (res.connected && !user?.collegeId) {
        await refreshUser();
      }
      if (res.student) {
        setStudentName((prev) => prev || res.student.full_name || "");
      }
      if (res.latestJoinRequest && !res.connected) {
        const jr = res.latestJoinRequest;
        setStudentName((prev) => prev || jr.student_name || "");
        setEnrollmentNo((prev) => prev || jr.enrollment_no || "");
        setDepartmentCode((prev) => prev || jr.department_code || "");
        setCourseName((prev) => prev || jr.course_name || "");
        setAdmissionYear((prev) => prev || (jr.admission_year ? String(jr.admission_year) : ""));
        setCollegeQuery((prev) => prev || `${jr.college_name} (${jr.college_code})`);
        if (jr.custom_details && typeof jr.custom_details === "object") {
          setCustomDetails((prev) => (Object.keys(prev).length > 0 ? prev : jr.custom_details));
        }
      }
    } catch (err: any) {
      toast(err.message || "Failed to load college dashboard", "error");
    }
  }, [refreshUser, toast, user?.collegeId]);

  useEffect(() => {
    load();
  }, [load]);

  // Live lookup by College Name OR Generated College Code across all colleges
  useEffect(() => {
    const t = setTimeout(() => {
      const cleanQuery = collegeQuery.replace(/\s*\([^)]+\)\s*$/, "").trim();
      apiFetch<{ colleges: any[] }>(`/student/colleges/lookup?q=${encodeURIComponent(cleanQuery)}`)
        .then((res) => {
          const list = res.colleges || [];
          setLookupColleges(list);
          const exact = list.find(
            (c) =>
              c.college_code.toLowerCase() === collegeQuery.trim().toLowerCase() ||
              c.college_name.toLowerCase() === collegeQuery.trim().toLowerCase() ||
              `${c.college_name} (${c.college_code})`.toLowerCase() === collegeQuery.trim().toLowerCase()
          );
          if (exact) setSelectedCollege(exact);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [collegeQuery]);

  const deptConfigField = useMemo(() => {
    const fields: any[] = selectedCollege?.required_student_fields || [];
    return fields.find(
      (f) => String(f.label || f.fieldName || f.name || "").trim().toLowerCase() === "department"
    );
  }, [selectedCollege]);

  const courseConfigField = useMemo(() => {
    const fields: any[] = selectedCollege?.required_student_fields || [];
    return fields.find(
      (f) => String(f.label || f.fieldName || f.name || "").trim().toLowerCase() === "course"
    );
  }, [selectedCollege]);

  const departmentOptions = useMemo(() => {
    const configuredSubFields: any[] = Array.isArray(deptConfigField?.subFields)
      ? deptConfigField.subFields
      : [];
    const fromTable = Array.isArray(selectedCollege?.departments)
      ? selectedCollege.departments.map((d: any) => ({
          code: d.code,
          name: `${d.name} (${d.code})`,
          degree: d.degree_program,
          subFields: [] as any[],
        }))
      : [];

    if (configuredSubFields.length > 0) {
      const subOpts = configuredSubFields.map((sf: any) => ({
        code: sf.name,
        name: sf.name,
        degree: sf.name,
        subFields: Array.isArray(sf.subFields) ? sf.subFields : [],
      }));
      const seen = new Set(subOpts.map((o) => o.code.toLowerCase()));
      const merged = [
        ...subOpts,
        ...fromTable.filter((d: any) => !seen.has(String(d.code || "").toLowerCase())),
      ];
      return merged;
    }

    if (fromTable.length > 0) return fromTable;
    return DEFAULT_DEPARTMENTS.map((d) => ({ ...d, degree: "B.Tech", subFields: [] as any[] }));
  }, [deptConfigField, selectedCollege]);

  const activeDepartmentSubFields = useMemo(() => {
    const found = departmentOptions.find((d: any) => d.code === departmentCode);
    return Array.isArray(found?.subFields) ? found.subFields : [];
  }, [departmentOptions, departmentCode]);

  const extraRequiredFields = useMemo(() => {
    const fields: any[] = selectedCollege?.required_student_fields || [];
    const coreKeys = new Set([
      "full_name",
      "student_name",
      "enrollment_no",
      "department_code",
      "department",
      "course_name",
      "course",
      "admission_year",
      "semester",
      "email",
      "mobile",
    ]);
    const coreNames = new Set([
      "student name",
      "full name",
      "roll number",
      "enrollment number",
      "enrollment no",
      "department",
      "course",
      "admission year",
      "semester",
      "email",
      "mobile",
    ]);
    return fields
      .map((f) => ({
        ...f,
        displayLabel: String(f.label || f.fieldName || f.name || "").trim(),
      }))
      .filter((f) => {
        if (f.enabled === false || !f.displayLabel) return false;
        const keyLower = String(f.key || "").toLowerCase();
        const nameLower = f.displayLabel.toLowerCase();
        return !coreKeys.has(keyLower) && !coreNames.has(nameLower);
      });
  }, [selectedCollege]);

  const focusJoinForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => enrollmentInputRef.current?.focus(), 250);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentCode || !courseName.trim() || !admissionYear) {
      toast("Please fill Department, Course, and Admission Year", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ joinRequest: any; matchedCollege: any }>("/student/college-request", {
        method: "POST",
        body: JSON.stringify({
          collegeQuery: selectedCollege?.college_code || collegeQuery,
          collegeId: selectedCollege?.id,
          studentName,
          enrollmentNo,
          departmentCode,
          courseName: courseName.trim(),
          admissionYear: Number(admissionYear),
          customDetails,
          includeBuiltCv,
          cvFileName: uploadedCvName || undefined,
        }),
      });
      toast(`Request sent to ${res.matchedCollege.college_name} (${res.matchedCollege.college_code})! Waiting for approval.`);
      await refreshUser();
      await load();
    } catch (err: any) {
      toast(err.message || "Failed to submit join request", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyJob = async (prId: number) => {
    const ok = await confirm({
      title: "Confirm Application?",
      message: "Are you sure you want to apply for this placement opportunity using your profile & CV?",
      confirmText: "Yes, Apply Now",
      tone: "primary",
    });
    if (!ok) return;
    try {
      await apiFetch(`/student/jobs/${prId}/apply`, { method: "POST" });
      toast("Applied successfully!");
      load();
    } catch (err: any) {
      toast(err.message || "Could not apply", "error");
    }
  };

  if (!dashboard) return <div className="p-8 text-sm text-slate-400">Loading college space...</div>;

  /* ---------------- NOT CONNECTED VIEW (students.pdf Page 1 & 3 + Reference Screen) ---------------- */
  if (!dashboard.connected) {
    const req = dashboard.latestJoinRequest;
    const isPending = req?.status === "Pending";
    const isRejected = req?.status === "Rejected";

    return (
      <div className="space-y-5 max-w-4xl">
        {/* Page Header */}
        <div>
          <div className="ph-breadcrumb">Student Panel / College Placement</div>
          <h1 className="ph-page-title mt-1">College / Institute</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Connect with your college to access placement opportunities, updates and communicate with the college admin.
          </p>
        </div>

        {/* Status Banner Card matching uploaded mobile/web screenshot */}
        <div className="ph-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EBF3FF] text-[#0756D9] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#14233B] text-sm sm:text-base">
                  {isPending
                    ? "Request Pending College Approval"
                    : isRejected
                    ? "College Request Rejected"
                    : "College not connected yet"}
                </span>
                {req?.status && <StatusBadge status={req.status} />}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {isPending
                  ? `Waiting for ${req.college_name} (${req.college_code}) to accept your request. College space will appear once accepted.`
                  : isRejected
                  ? `Please review the feedback below, correct your details, and resubmit.`
                  : "You are not linked with any college/institute."}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={focusJoinForm}
            className="ph-btn-primary w-full sm:w-auto px-4 py-2.5 text-xs shrink-0"
          >
            <Plus className="w-4 h-4" /> Request to Join College
          </button>
        </div>

        {/* Request to Join College Form (with College Name or Code + C.V also!) */}
        <form ref={formRef} onSubmit={handleJoinSubmit} className="ph-card p-4 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#14233B]">Request to Join College</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Send a request to your college/institute for verification and access to placement services.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Student Name <span className="text-rose-500">*</span>
              </label>
              <input
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your full name"
                className="ph-input"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Enrollment / Roll Number <span className="text-rose-500">*</span>
              </label>
              <input
                ref={enrollmentInputRef}
                required
                value={enrollmentNo}
                onChange={(e) => setEnrollmentNo(e.target.value)}
                placeholder="Enter enrollment / roll number"
                className="ph-input"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Department <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={departmentCode}
                onChange={(e) => {
                  const val = e.target.value;
                  const oldPrefix = departmentCode ? `${departmentCode} - ` : "";
                  setDepartmentCode(val);
                  if (oldPrefix) {
                    setCustomDetails((prev) => {
                      const next = { ...prev };
                      for (const k of Object.keys(next)) {
                        if (k.startsWith(oldPrefix)) delete next[k];
                      }
                      return next;
                    });
                  }
                }}
                className="ph-input bg-white"
              >
                <option value="">Select department</option>
                {departmentOptions.map((d: any) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {activeDepartmentSubFields.map((sub: any) => {
              const subKey = String(sub.name || "").trim();
              if (!subKey) return null;
              const detailKey = `${departmentCode} - ${subKey}`;
              const opts: any[] = Array.isArray(sub.subFields) ? sub.subFields : [];
              return (
                <div key={`dept-sub-${sub.id || subKey}`}>
                  <label className="block font-semibold text-slate-800 mb-1.5">
                    {departmentCode} – {subKey}{" "}
                    {deptConfigField?.required !== false && <span className="text-rose-500">*</span>}
                  </label>
                  {opts.length > 0 ? (
                    <select
                      required={deptConfigField?.required !== false}
                      value={customDetails[detailKey] || ""}
                      onChange={(e) =>
                        setCustomDetails((prev) => ({ ...prev, [detailKey]: e.target.value }))
                      }
                      className="ph-input bg-white"
                    >
                      <option value="">Select {subKey.toLowerCase()}</option>
                      {opts.map((o: any) => (
                        <option key={o.id || o.name} value={o.name}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      required={deptConfigField?.required !== false}
                      value={customDetails[detailKey] || ""}
                      onChange={(e) =>
                        setCustomDetails((prev) => ({ ...prev, [detailKey]: e.target.value }))
                      }
                      placeholder={`Enter ${subKey.toLowerCase()}`}
                      className="ph-input"
                    />
                  )}
                </div>
              );
            })}

            {(() => {
              const courseSubList: any[] = Array.isArray(courseConfigField?.subFields)
                ? courseConfigField.subFields
                : [];
              const selectedCourseSub = courseSubList.find((sf: any) => sf.name === courseName);
              const nestedCourseChildren: any[] = Array.isArray(selectedCourseSub?.subFields)
                ? selectedCourseSub.subFields
                : [];
              return (
                <>
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1.5">
                      Course <span className="text-rose-500">*</span>
                    </label>
                    {courseSubList.length > 0 ? (
                      <select
                        required
                        value={courseName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCourseName(val);
                          setCustomDetails((prev) => ({ ...prev, Course: val }));
                        }}
                        className="ph-input bg-white"
                      >
                        <option value="">Select course</option>
                        {courseSubList.map((sf: any) => (
                          <option key={sf.id || sf.name} value={sf.name}>
                            {sf.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        value={courseName}
                        onChange={(e) => setCourseName(e.target.value)}
                        placeholder="Enter your course (e.g., B.Tech, MBA)"
                        className="ph-input"
                      />
                    )}
                  </div>
                  {nestedCourseChildren.map((child: any) => {
                    const childKey = `Course - ${child.name}`;
                    const opts: any[] = Array.isArray(child.subFields) ? child.subFields : [];
                    return (
                      <div key={`course-sub-${child.id || child.name}`}>
                        <label className="block font-semibold text-slate-800 mb-1.5">
                          {selectedCourseSub.name} – {child.name}{" "}
                          {courseConfigField?.required && <span className="text-rose-500">*</span>}
                        </label>
                        {opts.length > 0 ? (
                          <select
                            required={Boolean(courseConfigField?.required)}
                            value={customDetails[childKey] || ""}
                            onChange={(e) =>
                              setCustomDetails((prev) => ({ ...prev, [childKey]: e.target.value }))
                            }
                            className="ph-input bg-white"
                          >
                            <option value="">Select {child.name.toLowerCase()}</option>
                            {opts.map((o: any) => (
                              <option key={o.id || o.name} value={o.name}>
                                {o.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            required={Boolean(courseConfigField?.required)}
                            value={customDetails[childKey] || ""}
                            onChange={(e) =>
                              setCustomDetails((prev) => ({ ...prev, [childKey]: e.target.value }))
                            }
                            placeholder={`Enter ${child.name.toLowerCase()}`}
                            className="ph-input"
                          />
                        )}
                      </div>
                    );
                  })}
                </>
              );
            })()}

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Admission Year <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={admissionYear}
                onChange={(e) => setAdmissionYear(e.target.value)}
                className="ph-input bg-white"
              >
                <option value="">Select year</option>
                <option value="2022">2022</option>
                <option value="2023">2023</option>
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>
            </div>

            {/* College Name or Code generated by college (students.pdf Page 3) */}
            <div className="relative">
              <label className="block font-semibold text-slate-800 mb-1.5">
                College Name or College Code <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-3" />
                <input
                  required
                  value={collegeQuery}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    setCollegeQuery(e.target.value);
                    setSelectedCollege(null);
                    setShowDropdown(true);
                  }}
                  placeholder="Enter college / institute name or code"
                  className="ph-input pl-9"
                />
              </div>

              {showDropdown && lookupColleges.length > 0 && !selectedCollege && (
                <div className="mt-1.5 border border-[#D8E3F0] rounded-xl bg-white shadow-lg max-h-44 overflow-y-auto divide-y divide-slate-100">
                  {lookupColleges.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setSelectedCollege(c);
                        setCollegeQuery(`${c.college_name} (${c.college_code})`);
                        setShowDropdown(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#EDF4FD] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{c.college_name}</div>
                        {c.city && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {c.city}
                            {c.state ? `, ${c.state}` : ""}
                          </div>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-[#DCEBFC] text-[#0756D9] font-bold text-[10px] shrink-0">
                        {c.college_code}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedCollege && (
                <div className="mt-1.5 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Selected: {selectedCollege.college_name} ({selectedCollege.college_code})
                </div>
              )}
            </div>

            {/* Extra college-specific required fields if configured by that college */}
            {extraRequiredFields.map((field: any) => {
              const fieldKey = field.id || field.key || field.displayLabel;
              const subList: any[] = Array.isArray(field.subFields) ? field.subFields : [];
              const selectedSubVal = customDetails[field.displayLabel] ?? customDetails[fieldKey] ?? "";
              const matchedSub = subList.find((sf: any) => sf.name === selectedSubVal);
              const nestedChildren: any[] = Array.isArray(matchedSub?.subFields)
                ? matchedSub.subFields
                : [];
              return (
                <React.Fragment key={fieldKey}>
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1.5">
                      {field.displayLabel} {field.required && <span className="text-rose-500">*</span>}
                    </label>
                    {subList.length > 0 ? (
                      <select
                        required={Boolean(field.required)}
                        value={selectedSubVal}
                        onChange={(e) =>
                          setCustomDetails((prev) => ({
                            ...prev,
                            [field.displayLabel]: e.target.value,
                          }))
                        }
                        className="ph-input bg-white"
                      >
                        <option value="">Select {field.displayLabel.toLowerCase()}</option>
                        {subList.map((sf: any) => (
                          <option key={sf.id || sf.name} value={sf.name}>
                            {sf.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required={Boolean(field.required)}
                        type={field.fieldType === "Number" || field.fieldType === "Year" ? "number" : "text"}
                        value={customDetails[fieldKey] || ""}
                        onChange={(e) =>
                          setCustomDetails((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                        }
                        placeholder={`Enter ${field.displayLabel.toLowerCase()}`}
                        className="ph-input"
                      />
                    )}
                  </div>

                  {nestedChildren.map((child: any) => {
                    const childKey = `${field.displayLabel} - ${child.name}`;
                    const opts: any[] = Array.isArray(child.subFields) ? child.subFields : [];
                    return (
                      <div key={`${fieldKey}-${child.id || child.name}`}>
                        <label className="block font-semibold text-slate-800 mb-1.5">
                          {matchedSub.name} – {child.name}{" "}
                          {field.required && <span className="text-rose-500">*</span>}
                        </label>
                        {opts.length > 0 ? (
                          <select
                            required={Boolean(field.required)}
                            value={customDetails[childKey] || ""}
                            onChange={(e) =>
                              setCustomDetails((prev) => ({ ...prev, [childKey]: e.target.value }))
                            }
                            className="ph-input bg-white"
                          >
                            <option value="">Select {child.name.toLowerCase()}</option>
                            {opts.map((o: any) => (
                              <option key={o.id || o.name} value={o.name}>
                                {o.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            required={Boolean(field.required)}
                            value={customDetails[childKey] || ""}
                            onChange={(e) =>
                              setCustomDetails((prev) => ({ ...prev, [childKey]: e.target.value }))
                            }
                            placeholder={`Enter ${child.name.toLowerCase()}`}
                            className="ph-input"
                          />
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>

          {/* C.V also section (students.pdf Page 3 annotation) */}
          <div className="ph-callout-info p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-xs text-[#14233B]">
                <FileText className="w-4 h-4 text-[#0756D9]" />
                Attach / Include Your CV with College Request
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCvPreview(true)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#D8E3F0] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#DCEBFC]/60"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview My CV
                </button>
                <Link href="/student/cv" className="text-xs text-[#0756D9] font-semibold hover:underline">
                  Edit My CV →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#D8E3F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBuiltCv}
                  onChange={(e) => setIncludeBuiltCv(e.target.checked)}
                />
                <span className="text-slate-700">
                  Include my built Placement Hub CV ({dashboard.student?.cv_completion ?? 80}% complete)
                </span>
              </label>

              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#D8E3F0] cursor-pointer hover:bg-slate-50">
                <span className="inline-flex items-center gap-1.5 text-slate-700 truncate">
                  <Upload className="w-4 h-4 text-[#0756D9] shrink-0" />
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
              disabled={submitting}
              className="ph-btn-primary px-5 py-2.5 text-xs"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting..." : isPending ? "Update & Resubmit Request" : "Submit Request"}
            </button>
          </div>
        </form>

        {/* How it works? Full-width soft blue card matching screenshot */}
        <div className="ph-callout-info p-5 text-xs sm:text-sm space-y-2.5">
          <div className="font-bold text-sm text-[#14233B] flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#0756D9]/15 text-[#0756D9] flex items-center justify-center">
              <Info className="w-3.5 h-3.5" />
            </span>
            How it works?
          </div>
          <ul className="list-disc pl-6 space-y-1.5 text-xs text-slate-700 marker:text-[#0756D9]">
            <li>Your request will be reviewed by your college/institute admin.</li>
            <li>Enter your College Name or generated College Code and attach your CV for quick admission verification.</li>
            <li>The admin will verify your details with the admission records.</li>
            <li>
              Once accepted, you will get access to placement opportunities, application tracking, interview
              schedules, feedback and direct messaging with the college admin.
            </li>
          </ul>
        </div>

        {/* Request Status Full-width card matching screenshot */}
        <div className="ph-card p-5 space-y-3 text-xs">
          <h3 className="text-base font-bold text-[#14233B]">Request Status</h3>
          {(() => {
            const requests: any[] =
              Array.isArray(dashboard.joinRequests) && dashboard.joinRequests.length > 0
                ? dashboard.joinRequests
                : req
                ? [req]
                : [];
            if (requests.length === 0) {
              return (
                <div className="flex items-center gap-3.5 p-4 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0]">
                  <div className="w-9 h-9 rounded-full bg-[#EBF3FF] text-[#0756D9] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-[#14233B]">No request submitted</div>
                    <div className="text-xs text-[#64748B] mt-0.5">You have not sent any college request yet.</div>
                  </div>
                </div>
              );
            }
            return requests.map((item) => (
              <div key={item.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#14233B]">{item.college_name}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#DCEBFC] text-[#0756D9] font-bold text-[10px]">
                      {item.college_code}
                    </span>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Roll No: <strong>{item.enrollment_no}</strong></span>
                  <span>Department: <strong>{item.department_code}</strong></span>
                  <span>Course: <strong>{item.course_name}</strong></span>
                  <span>Admission Year: <strong>{item.admission_year}</strong></span>
                  <span>CV: <strong>{item.cv_file_name || "Included"}</strong></span>
                </div>
                {item.status === "Pending" && (
                  <div className="text-[#0756D9] bg-[#EDF4FD] px-3 py-2 rounded-lg border border-[#D8E3F0]">
                    Your request is waiting for approval from <strong>{item.college_name}</strong>. Your connected college
                    space will unlock as soon as the college accepts it.
                  </div>
                )}
                {item.status === "Rejected" && item.rejection_reason && (
                  <div className="text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
                    <strong>Reason:</strong> {item.rejection_reason} — Correct your details above and resubmit.
                  </div>
                )}
              </div>
            ));
          })()}
        </div>

        {/* Bottom Amber Note Banner matching screenshot */}
        <div className="ph-callout-note p-4 flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#14233B]">Note:</strong> If your request is rejected, the college will provide a
            reason for rejection and the required corrections. You can correct your details and resubmit the request.
          </span>
        </div>

        <Modal open={showCvPreview} onClose={() => setShowCvPreview(false)} title="My CV Preview">
          <CvPreviewCard cvData={dashboard.student?.cv_data} />
        </Modal>
      </div>
    );
  }

  /* ---------------- CONNECTED COLLEGE DASHBOARD (Uniform Theme Across ALL Colleges!) ---------------- */
  const s = dashboard.student;
  const kpis = dashboard.kpis || {};
  const statusApps = (dashboard.applications || []).filter((a: any) => {
    if (statusTab === "Selected") return a.status === "Hired";
    if (statusTab === "Interview") return a.status === "Interview Scheduled";
    return a.status === statusTab;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Greeting Header Card matching Student Dashboard Mobile Screenshot 2 */}
      <div className="ph-card p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#DCEBFC] border-2 border-white shadow-sm text-[#082F63] font-bold text-base sm:text-lg flex items-center justify-center shrink-0">
            {(s.full_name || "S")
              .split(/\s+/)
              .slice(0, 2)
              .map((p: string) => p[0] || "")
              .join("")
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[24px] font-bold text-[#14233B] leading-tight truncate">
              Hello, {s.full_name}
            </h1>
            <p className="text-[12.5px] sm:text-[13.5px] text-[#64748B] font-medium mt-0.5">
              Student Panel • {s.college_name}
            </p>
          </div>
        </div>
        <div className="hidden sm:block text-right">
          <div className="ph-breadcrumb">Student Panel / College Placement</div>
        </div>
      </div>

      {/* Connected College Header Card — identical theme for ALL colleges */}
      <div className="ph-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[12px] bg-[#082F63] text-white font-bold text-xs flex flex-col items-center justify-center shrink-0 shadow-sm px-1">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6 mb-0.5 text-[#DCEBFC]" />
            <span className="tracking-tight text-[8.5px] sm:text-[10px] leading-none text-center max-w-full truncate">{s.college_code}</span>
          </div>
          <div className="min-w-0">
            <h2 className="text-[16px] sm:text-[19px] font-bold text-[#14233B] leading-snug">{s.college_name}</h2>
            <div className="text-[12.5px] sm:text-[13px] text-[#64748B] mt-0.5">
              {s.department_code} • {s.course_name}
            </div>
            <div className="text-[12px] text-[#64748B] mt-0.5">
              Enrollment ID: <span className="font-medium text-[#14233B]">{s.enrollment_no}</span>
            </div>
          </div>
        </div>
        <div className="self-start sm:self-center shrink-0">
          <StatusBadge status="Connected / Verified" />
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard icon={<Briefcase className="w-5 h-5" />} value={kpis.activeOffers ?? 0} label="Active Offers" tone="blue" />
        <KpiCard icon={<FileText className="w-5 h-5" />} value={kpis.applied ?? 0} label="Applied" tone="purple" />
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="amber" />
        <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.upcomingInterviews ?? 0} label="Upcoming Interviews" tone="green" />
      </div>

      {/* Placement Opportunities */}
      <div className="ph-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[16px] sm:text-[18px] font-bold text-[#14233B]">Placement Opportunities ({(dashboard.opportunities || []).length})</h3>
          <Link href="/student/applications" className="text-xs font-semibold text-[#0756D9] hover:underline shrink-0">
            View All &gt;
          </Link>
        </div>

        <div className="space-y-2.5">
          {(dashboard.opportunities || []).length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F8FAFC] border border-[#D8E3F0] text-center text-xs text-[#64748B]">
              No active placement drives published yet by {s.college_name}. Check back soon!
            </div>
          ) : (
            (dashboard.opportunities || []).map((opp: any) => (
              <div
                key={opp.id}
                className="p-3.5 sm:p-4 rounded-xl border border-[#D8E3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#BFD7F8] transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-[10px] bg-[#082F63] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {opp.short_code || opp.company_name.slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#14233B] leading-snug">{opp.job_title}</div>
                    <div className="text-xs text-[#64748B] font-medium">{opp.company_name}</div>
                    <div className="text-[11.5px] text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>{opp.min_qualifications || "All Eligible Branches"}</span>
                      {opp.package_ctc && (
                        <>
                          <span>•</span>
                          <span className="font-bold text-[#0756D9]">{opp.package_ctc}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDetailOpp(opp)}
                    className="ph-btn-secondary px-3 py-2 sm:py-1.5 text-xs justify-center"
                  >
                    Details
                  </button>
                  {opp.already_applied ? (
                    <div className="flex justify-center">
                      <StatusBadge status="Applied" />
                    </div>
                  ) : (
                    <button onClick={() => handleApplyJob(opp.id)} className="ph-btn-primary px-3.5 py-2 text-xs justify-center">
                      View &amp; Apply
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* My Placement Status + College Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-8 ph-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] sm:text-[18px] font-bold text-[#14233B]">My Placement Status</h3>
            <Link href="/student/applications" className="text-xs text-[#0756D9] font-semibold hover:underline shrink-0">
              View All Applications &gt;
            </Link>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 whitespace-nowrap">
            {["Applied", "Shortlisted", "Interview", "Selected", "Rejected"].map((t) => (
              <button
                key={t}
                onClick={() => setStatusTab(t)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition shrink-0 ${
                  statusTab === t
                    ? "bg-[#0756D9] text-white border-[#0756D9]"
                    : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EDF4FD]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {statusApps.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center">No applications in {statusTab} status.</p>
            ) : (
              statusApps.map((a: any) => (
                <div key={a.id} className="p-3.5 rounded-xl border border-[#D8E3F0] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#082F63] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {(a.company_name || "C")[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#14233B] truncate">{a.company_name}</div>
                      <div className="text-[#64748B] truncate">
                        {a.role_applied} {a.package_ctc ? `• ${a.package_ctc}` : ""}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 ph-card p-4 sm:p-5 space-y-3 h-fit">
          <h3 className="text-[16px] sm:text-[18px] font-bold text-[#14233B]">College Support</h3>
          <Link
            href="/student/feedback"
            className="flex items-center justify-between p-4 rounded-xl border border-[#D8E3F0] hover:border-blue-300 bg-[#F8FAFC]"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-lg bg-[#EBF3FF] text-[#0756D9]">
                <Star className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold text-xs text-[#14233B]">My Feedback</div>
                <div className="text-[11px] text-[#64748B]">Submit assigned interview &amp; training forms</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
          <Link
            href="/student/messages"
            className="flex items-center justify-between p-4 rounded-xl border border-[#D8E3F0] hover:border-blue-300 bg-[#F8FAFC]"
          >
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-lg bg-[#EBF3FF] text-[#0756D9]">
                <MessageSquare className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold text-xs text-[#14233B]">Placement Admin Chat</div>
                <div className="text-[11px] text-[#64748B]">Message {s.college_name} directly</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      <Modal
        open={Boolean(detailOpp)}
        onClose={() => setDetailOpp(null)}
        title={detailOpp?.job_title || "Opportunity Details"}
        subtitle={detailOpp ? `${detailOpp.company_name} • ${detailOpp.package_ctc}` : ""}
        footer={
          detailOpp && !detailOpp.already_applied && (
            <button
              onClick={async () => {
                await handleApplyJob(detailOpp.id);
                setDetailOpp(null);
              }}
              className="ph-btn-primary px-4 py-2 text-xs"
            >
              Apply for this Role
            </button>
          )
        }
      >
        {detailOpp && (
          <div className="space-y-3 text-xs text-slate-700">
            <div><strong>Eligible Branches:</strong> {(detailOpp.eligible_branches || []).join(", ")}</div>
            <div><strong>Qualifications:</strong> {detailOpp.min_qualifications} (Min CGPA: {detailOpp.min_cgpa})</div>
            <div><strong>Hiring Mode:</strong> {detailOpp.hiring_mode}</div>
            <div><strong>Selection Rounds:</strong> {(detailOpp.selection_rounds || []).join(" → ")}</div>
            <div>
              <strong>Job Description (JD):</strong>
              <p className="mt-1 p-3 rounded-xl bg-[#EDF4FD]/60 border border-[#D8E3F0] text-slate-700 whitespace-pre-line">
                {detailOpp.job_description || "Contact college placement cell for details."}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
