"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  UserMinus,
  CheckSquare,
  Award,
  XCircle,
  Calendar,
  Search,
  Eye,
  Trash2,
  Plus,
  FileText,
  Sliders,
  Check,
  X,
  Copy,
  Save,
  RotateCcw,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KpiCard, Modal, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

export default function CollegeStudentsPage() {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"directory" | "cvBuilder">("directory");
  const [data, setData] = useState<any>({
    students: [],
    joinRequests: [],
    upcomingInterviews: [],
    kpis: {},
    collegeCode: "",
    requiredStudentFields: [],
    institutionalCvSections: [],
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusTab, setStatusTab] = useState("All");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: "",
    email: "",
    enrollmentNo: "",
    departmentCode: "CSE",
    courseName: "B.Tech (2026)",
    admissionYear: "2022",
    cgpa: "8.2",
  });
  const [bulkText, setBulkText] = useState("");
  const [bulkMode, setBulkMode] = useState(false);

  const [viewStudent, setViewStudent] = useState<any>(null);
  const [viewJoinRequest, setViewJoinRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Manage Students & CVs state (Page 16)
  const [reqFields, setReqFields] = useState<any[]>([]);
  const [cvSections, setCvSections] = useState<any[]>([]);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState("Text");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [manageTab, setManageTab] = useState<"required" | "cv" | "settings">("required");
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [removeSearch, setRemoveSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/college/students");
      setData(res);
      setReqFields(res.requiredStudentFields || []);
      setCvSections(res.institutionalCvSections || []);
    } catch (err: any) {
      toast(err.message || "Failed to load students", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredStudents = useMemo(() => {
    return (data.students || []).filter((s: any) => {
      if (deptFilter !== "All" && s.department_code !== deptFilter) return false;
      if (statusTab !== "All") {
        if (statusTab === "Selected" && s.placement_status !== "Hired") return false;
        if (statusTab === "Shortlisted" && s.placement_status !== "Shortlisted") return false;
        if (statusTab === "Interview" && s.placement_status !== "Interview Scheduled") return false;
        if (statusTab === "Rejected" && s.placement_status !== "Rejected") return false;
      }
      if (search && !`${s.full_name} ${s.enrollment_no} ${s.email}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [data.students, deptFilter, statusTab, search]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (bulkMode) {
        const lines = bulkText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        const students = lines.map((line) => {
          const [fullName, email, enrollmentNo, departmentCode, cgpa] = line.split(",").map((x) => x.trim());
          return { fullName, email, enrollmentNo, departmentCode: departmentCode || "CSE", cgpa: cgpa || "8.0" };
        });
        await apiFetch("/college/students", { method: "POST", body: JSON.stringify({ students }) });
        toast(`Imported ${students.length} student(s)!`);
      } else {
        await apiFetch("/college/students", { method: "POST", body: JSON.stringify(newStudent) });
        toast("Student added to college!");
      }
      setAddModalOpen(false);
      setBulkText("");
      setNewStudent({
        fullName: "",
        email: "",
        enrollmentNo: "",
        departmentCode: "CSE",
        courseName: "B.Tech (2026)",
        admissionYear: "2022",
        cgpa: "8.2",
      });
      loadData();
    } catch (err: any) {
      toast(err.message || "Failed to add student", "error");
    }
  };

  const handleRemoveStudent = async (id: number) => {
    try {
      await apiFetch(`/college/students/${id}`, { method: "DELETE" });
      toast("Student removed from college");
      loadData();
    } catch (err: any) {
      toast(err.message || "Remove failed", "error");
    }
  };

  const handleRespondJoinReq = async (id: number, action: "Accept" | "Reject") => {
    try {
      await apiFetch(`/college/student-requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ action, rejectionReason: rejectReason || undefined }),
      });
      toast(`Student request ${action === "Accept" ? "accepted" : "rejected"}!`);
      setViewJoinRequest(null);
      setRejectReason("");
      loadData();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const handleSaveCvConfig = async () => {
    try {
      await apiFetch("/college/cv-config", {
        method: "PUT",
        body: JSON.stringify({
          requiredStudentFields: reqFields,
          institutionalCvSections: cvSections,
        }),
      });
      toast("Required Student Details & Institutional CV saved!");
      loadData();
    } catch (err: any) {
      toast(err.message || "Save failed", "error");
    }
  };

  const kpis = data.kpis || {};
  const studentsList = data.students || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">
            {viewMode === "directory"
              ? "College Panel / Student Management"
              : "College Panel / Student Management / Manage Students & CVs"}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            {viewMode === "directory" ? "Student Management" : "Manage Students & CVs"}
          </h1>
          <p className="text-sm text-slate-500">
            {viewMode === "directory"
              ? "Manage student records, review join requests (by College Code & CV), and track placement activity."
              : "Add or remove students, configure required student details, and create a custom institutional CV format."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === "directory" ? (
            <button
              onClick={() => setViewMode("cvBuilder")}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
            >
              <Sliders className="w-4 h-4" /> Manage Students &amp; CVs
            </button>
          ) : (
            <button
              onClick={() => setViewMode("directory")}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              ← Back to Student Management
            </button>
          )}
        </div>
      </div>

      {viewMode === "directory" ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalStudents ?? 0} label="Total Students" tone="blue" />
            <KpiCard icon={<CheckSquare className="w-5 h-5" />} value={kpis.shortlisted ?? 0} label="Shortlisted" tone="purple" />
            <KpiCard icon={<Award className="w-5 h-5" />} value={kpis.selected ?? 0} label="Selected" tone="green" />
            <KpiCard icon={<XCircle className="w-5 h-5" />} value={kpis.rejected ?? 0} label="Rejected" tone="rose" />
            <KpiCard icon={<Calendar className="w-5 h-5" />} value={kpis.upcomingInterviews ?? 0} label="Upcoming Interviews" tone="amber" />
          </div>

          {/* Pending Student Requests Shown Prominently First */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <UserPlus className="w-4 h-4 text-blue-600" />
                Student Requests (Joined via College Name / Code &amp; CV)
              </div>
              <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {(data.joinRequests || []).filter((r: any) => r.status === "Pending").length} Pending
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Department / Course</th>
                    <th className="py-2.5 px-3">Code / Query Used</th>
                    <th className="py-2.5 px-3">CV Attached</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(data.joinRequests || []).length === 0 ? (
                    <tr><td colSpan={7} className="py-6 text-center text-slate-400">No student join requests yet.</td></tr>
                  ) : (
                    (data.joinRequests || []).map((jr: any, idx: number) => (
                      <tr key={jr.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{jr.student_name}</div>
                          <div className="text-[11px] text-slate-400">{jr.enrollment_no}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div>{jr.department_code}</div>
                          <div className="text-[11px] text-slate-400">{jr.course_name}</div>
                        </td>
                        <td className="py-3 px-3 font-medium text-blue-700">{jr.entered_college_query}</td>
                        <td className="py-3 px-3">
                          {jr.cv_attached ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <FileText className="w-3.5 h-3.5" /> {jr.cv_file_name || "CV Attached"}
                            </span>
                          ) : (
                            <span className="text-slate-400">No CV</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge status={jr.status} />
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {jr.status === "Pending" && (
                              <>
                                <button
                                  onClick={() => handleRespondJoinReq(jr.id, "Accept")}
                                  className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" /> Accept
                                </button>
                                <button
                                  onClick={() => setViewJoinRequest(jr)}
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" /> Reject
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => setViewJoinRequest(jr)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
                            >
                              View Details &amp; CV
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Students Table Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, enrollment ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="All">All Departments</option>
                <option value="CSE">CSE</option>
                <option value="IT">IT</option>
                <option value="ECE">ECE</option>
                <option value="ME">ME</option>
                <option value="CE">CE</option>
                <option value="Finance">Finance</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", "Shortlisted", "Interview", "Selected", "Rejected"].map((t) => (
                <button
                  key={t}
                  onClick={() => setStatusTab(t)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    statusTab === t
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Department / Course</th>
                    <th className="py-2.5 px-3">Company</th>
                    <th className="py-2.5 px-3">Placement Status</th>
                    <th className="py-2.5 px-3">Interview Schedule</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr><td colSpan={7} className="py-8 text-center text-slate-400">Loading students...</td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-slate-400">No matching students found.</td></tr>
                  ) : (
                    filteredStudents.map((s: any, idx: number) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{s.full_name}</div>
                          <div className="text-[11px] text-slate-400">{s.enrollment_no}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-800">{s.department_code}</div>
                          <div className="text-[11px] text-slate-400">{s.course_name}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{s.latest_company || "–"}</td>
                        <td className="py-3 px-3">
                          <StatusBadge status={s.placement_status || "Registered"} />
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {s.next_interview_date ? (
                            <div>
                              <div>{new Date(s.next_interview_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
                              <div className="text-[11px] text-slate-400">{s.next_interview_time} • {s.next_interview_venue}</div>
                            </div>
                          ) : (
                            "–"
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setViewStudent(s)}
                              title="View Profile & CV"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleRemoveStudent(s.id)}
                              title="Remove Student"
                              className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Manage Students & CVs View (college.pdf Page 16!) */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => {
                setBulkMode(false);
                setAddModalOpen(true);
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200 shadow-card hover:border-blue-300 text-left flex items-center gap-3.5"
            >
              <span className="p-3 rounded-xl bg-blue-50 text-blue-600"><UserPlus className="w-5 h-5" /></span>
              <div>
                <div className="font-bold text-sm text-slate-900">Add Students</div>
                <div className="text-xs text-slate-500">Add new students to the system (manual or bulk upload)</div>
              </div>
            </button>
            <button
              onClick={() => setRemoveModalOpen(true)}
              className="p-4 rounded-2xl bg-white border border-slate-200 shadow-card hover:border-blue-300 text-left flex items-center gap-3.5"
            >
              <span className="p-3 rounded-xl bg-rose-50 text-rose-600"><UserMinus className="w-5 h-5" /></span>
              <div>
                <div className="font-bold text-sm text-slate-900">Remove Students</div>
                <div className="text-xs text-slate-500">Remove existing students from the college ({studentsList.length})</div>
              </div>
            </button>
            <button
              onClick={() => setManageTab("cv")}
              className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 hover:border-blue-400 text-left flex items-center gap-3.5"
            >
              <span className="p-3 rounded-xl bg-blue-600 text-white"><FileText className="w-5 h-5" /></span>
              <div>
                <div className="font-bold text-sm text-slate-900">Create Institutional CV</div>
                <div className="text-xs text-slate-600">Design and manage your college&apos;s CV format for students</div>
              </div>
            </button>
          </div>

          {/* 3 Sub-Tabs matching college.pdf Page 16 */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "required", label: "Required Details" },
                { key: "cv", label: "Institutional CV Builder" },
                { key: "settings", label: "Settings & College Code" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => setManageTab(t.key)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  manageTab === t.key
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {manageTab === "settings" ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4 max-w-2xl">
              <h3 className="font-bold text-slate-900">Student Registration &amp; College Code Settings</h3>
              <p className="text-xs text-slate-500">
                Share this unique generated College Code with your students so they can connect to your college via{" "}
                <strong>College / Institute</strong>.
              </p>
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Generated College Code</div>
                  <div className="text-2xl font-extrabold tracking-widest text-slate-900 mt-1">{data.collegeCode}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(data.collegeCode);
                      toast(`Copied College Code: ${data.collegeCode}`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-4 h-4" /> Copy Code
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await apiFetch<{ college: any }>("/college/profile/regenerate-code", { method: "POST" });
                      setData((prev: any) => ({ ...prev, collegeCode: res.college.college_code }));
                      toast(`Regenerated College Code: ${res.college.college_code}`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    Regenerate Code
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Required Student Details */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Required Student Details</h3>
              </div>
              <div className="flex gap-2">
                <input
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                  placeholder="New field name (e.g., LinkedIn URL)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option>Text</option>
                  <option>Dropdown</option>
                  <option>Year</option>
                  <option>Number</option>
                </select>
                <button
                  onClick={() => {
                    if (!newFieldName.trim()) return;
                    setReqFields([
                      ...reqFields,
                      { id: `f-${Date.now()}`, fieldName: newFieldName.trim(), fieldType: newFieldType, required: true },
                    ]);
                    setNewFieldName("");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Field
                </button>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {reqFields.map((f, idx) => (
                  <div key={f.id || idx} className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white">
                    <div>
                      <span className="font-semibold text-slate-800">{idx + 1}. {f.fieldName}</span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">{f.fieldType}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
                        <input
                          type="checkbox"
                          checked={Boolean(f.required)}
                          onChange={(e) =>
                            setReqFields(reqFields.map((x, i) => (i === idx ? { ...x, required: e.target.checked } : x)))
                          }
                        />
                        Required
                      </label>
                      <button
                        onClick={() => setReqFields(reqFields.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Create Institutional CV + Preview */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Create Institutional CV Sections</h3>
                <div className="flex gap-2">
                  <input
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    placeholder="Add custom section..."
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!newSectionTitle.trim()) return;
                      const key = newSectionTitle.toLowerCase().replace(/[^a-z0-9]/g, "_");
                      setCvSections([...cvSections, { id: `s-${Date.now()}`, key, title: newSectionTitle.trim(), enabled: true }]);
                      setNewSectionTitle("");
                    }}
                    className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 text-xs font-semibold"
                  >
                    + Add Section
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  {cvSections.map((sec, idx) => (
                    <div
                      key={sec.id || idx}
                      className="px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-800">{sec.title}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(sec.enabled)}
                          onChange={(e) =>
                            setCvSections(cvSections.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)))
                          }
                        />
                        <button
                          onClick={() => setCvSections(cvSections.filter((_, i) => i !== idx))}
                          className="text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-2">CV Preview (Institutional Format)</div>
                  <CvPreviewCard
                    sections={cvSections}
                    cvData={{
                      personal: { fullName: "Your Name", email: "youremail@abcit.ac.in", mobile: "+91 98765 43210", city: "Bhopal", state: "MP" },
                      education: [{ qualification: "B.Tech (CSE)", institute: "ABC Institute of Technology", year: "2026", score: "8.5 CGPA" }],
                      skills: ["Java", "Python", "React", "PostgreSQL"],
                      projects: [{ title: "Placement Hub", description: "Campus recruitment platform" }],
                      internships: [{ role: "Software Intern", company: "TechNova Solutions", duration: "Jun – Aug 2025" }],
                      certifications: [{ name: "AWS Cloud Practitioner", issuer: "Amazon" }],
                      achievements: ["Hackathon Winner 2025"],
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={loadData}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset to Default
                </button>
                <button
                  onClick={handleSaveCvConfig}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Remove Students Modal */}
      <Modal
        open={removeModalOpen}
        onClose={() => setRemoveModalOpen(false)}
        title="Remove Students from College"
        subtitle="Select enrolled students to remove from your college roster."
      >
        <div className="space-y-3 text-xs">
          <input
            value={removeSearch}
            onChange={(e) => setRemoveSearch(e.target.value)}
            placeholder="Search by student name or roll number..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200"
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {studentsList
              .filter((s: any) => `${s.full_name} ${s.enrollment_no}`.toLowerCase().includes(removeSearch.toLowerCase()))
              .map((s: any) => (
                <div key={s.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{s.full_name}</div>
                    <div className="text-[11px] text-slate-500">{s.enrollment_no} • {s.department_code}</div>
                  </div>
                  <button
                    onClick={() => handleRemoveStudent(s.id)}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1"
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              ))}
          </div>
        </div>
      </Modal>

      {/* Add Student Modal (Manual or Bulk) */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Students to College"
        subtitle="Add a student manually or bulk import CSV lines."
      >
        <div className="space-y-4 text-xs">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setBulkMode(false)}
              className={`px-3 py-1.5 rounded-lg font-semibold ${!bulkMode ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Single Student
            </button>
            <button
              type="button"
              onClick={() => setBulkMode(true)}
              className={`px-3 py-1.5 rounded-lg font-semibold ${bulkMode ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Bulk CSV Import
            </button>
          </div>
          <form onSubmit={handleAddStudent} className="space-y-3">
            {bulkMode ? (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Paste rows: Name, Email, Roll No, Branch, CGPA
                </label>
                <textarea
                  rows={5}
                  required
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Aman Tiwari, aman.tiwari@abcit.ac.in, 2024CSE099, CSE, 8.6"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
                  <input
                    required
                    value={newStudent.fullName}
                    onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roll / Enrollment No *</label>
                  <input
                    required
                    value={newStudent.enrollmentNo}
                    onChange={(e) => setNewStudent({ ...newStudent, enrollmentNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={newStudent.departmentCode}
                    onChange={(e) => setNewStudent({ ...newStudent, departmentCode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option>CSE</option>
                    <option>IT</option>
                    <option>ECE</option>
                    <option>ME</option>
                    <option>CE</option>
                    <option>Finance</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Course</label>
                  <input
                    value={newStudent.courseName}
                    onChange={(e) => setNewStudent({ ...newStudent, courseName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CGPA</label>
                  <input
                    value={newStudent.cgpa}
                    onChange={(e) => setNewStudent({ ...newStudent, cgpa: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold">
                Save Student
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* View Student Profile & CV Modal */}
      <Modal
        open={Boolean(viewStudent)}
        onClose={() => setViewStudent(null)}
        title={viewStudent?.full_name || "Student CV"}
        subtitle={viewStudent ? `${viewStudent.enrollment_no} • ${viewStudent.department_code}` : ""}
      >
        {viewStudent && <CvPreviewCard cvData={viewStudent.cv_data} />}
      </Modal>

      {/* View Student Join Request + CV + Accept/Reject Modal */}
      <Modal
        open={Boolean(viewJoinRequest)}
        onClose={() => setViewJoinRequest(null)}
        title={viewJoinRequest ? `Student Join Request – ${viewJoinRequest.student_name}` : ""}
        subtitle={viewJoinRequest ? `Matched using: ${viewJoinRequest.entered_college_query}` : ""}
        footer={
          viewJoinRequest && (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              {viewJoinRequest.status === "Pending" && (
                <input
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Optional rejection reason..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              )}
              <div className="flex items-center gap-2 ml-auto">
                {viewJoinRequest.status === "Pending" && (
                  <>
                    <button
                      onClick={() => handleRespondJoinReq(viewJoinRequest.id, "Reject")}
                      className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleRespondJoinReq(viewJoinRequest.id, "Accept")}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Accept Student
                    </button>
                  </>
                )}
                <button
                  onClick={() => setViewJoinRequest(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {viewJoinRequest && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div><strong>Enrollment No:</strong> {viewJoinRequest.enrollment_no}</div>
              <div><strong>Department:</strong> {viewJoinRequest.department_code}</div>
              <div><strong>Course:</strong> {viewJoinRequest.course_name}</div>
              <div><strong>Admission Year / Sem:</strong> {viewJoinRequest.admission_year} • {viewJoinRequest.semester}</div>
              <div className="col-span-2"><strong>CV Attachment:</strong> {viewJoinRequest.cv_file_name || "Institutional CV Profile"}</div>
            </div>
            {viewJoinRequest.cv_snapshot && Object.keys(viewJoinRequest.cv_snapshot).length > 0 && (
              <CvPreviewCard cvData={viewJoinRequest.cv_snapshot} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
