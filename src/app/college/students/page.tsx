"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  List,
  Layers,
  Settings,
  Info,
  GripVertical,
  Pencil,
  ChevronDown,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { KpiCard, Modal, StatusBadge, useToast } from "@/components/ui";
import { CvPreviewCard } from "@/components/cv/CvPreviewCard";

const DEFAULT_REQUIRED_FIELDS = [
  { id: "f1", fieldName: "Student Name", fieldType: "Text", required: true },
  { id: "f2", fieldName: "Department", fieldType: "Dropdown", required: true },
  { id: "f3", fieldName: "Roll Number", fieldType: "Text", required: true },
  { id: "f4", fieldName: "Course", fieldType: "Dropdown", required: true },
  { id: "f5", fieldName: "Admission Year", fieldType: "Year", required: true },
];

const DEFAULT_CV_SECTIONS = [
  { id: "s1", key: "personal", title: "Personal Information", enabled: true },
  { id: "s2", key: "education", title: "Education", enabled: true },
  { id: "s3", key: "skills", title: "Skills", enabled: true },
  { id: "s4", key: "projects", title: "Projects", enabled: true },
  { id: "s5", key: "certifications", title: "Certifications", enabled: false },
  { id: "s6", key: "internship", title: "Work Experience", enabled: false },
  { id: "s7", key: "achievements", title: "Achievements", enabled: false },
  { id: "s8", key: "extracurricular", title: "Extracurricular Activities", enabled: false },
  { id: "s9", key: "references", title: "References", enabled: false },
];

function PillToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-[#0756D9]" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[18px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

export default function CollegeStudentsPage() {
  const { user } = useAuth();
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
    departmentCode: "",
    courseName: "",
    admissionYear: "",
    cgpa: "",
  });
  const [bulkText, setBulkText] = useState("");
  const [bulkMode, setBulkMode] = useState(false);

  const [viewStudent, setViewStudent] = useState<any>(null);
  const [viewJoinRequest, setViewJoinRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Manage Students & CVs state (Page 16)
  const [manageTab, setManageTab] = useState<"required" | "builder" | "settings">("required");
  const [reqFields, setReqFields] = useState<any[]>([]);
  const [cvSections, setCvSections] = useState<any[]>([]);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState("Text");
  const [addFieldOpen, setAddFieldOpen] = useState(false);
  const [editingFieldIdx, setEditingFieldIdx] = useState<number | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [editingSectionIdx, setEditingSectionIdx] = useState<number | null>(null);
  const [dragFieldIdx, setDragFieldIdx] = useState<number | null>(null);
  const [dragSectionIdx, setDragSectionIdx] = useState<number | null>(null);
  const [cvPreviewModalOpen, setCvPreviewModalOpen] = useState(false);
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [removeSearch, setRemoveSearch] = useState("");
  const cvBuilderRef = useRef<HTMLDivElement | null>(null);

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
        departmentCode: "",
        courseName: "",
        admissionYear: "",
        cgpa: "",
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
          <div className="ph-breadcrumb">
            {viewMode === "directory"
              ? "College Panel / Student Management"
              : "College Panel / Student Management / Manage Students & CVs"}
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <Users className="w-6 h-6 text-[#0756D9] shrink-0" />
            <h1 className="ph-page-title">
              {viewMode === "directory" ? "Student Management" : "Manage Students & CVs"}
            </h1>
          </div>
          <p className="text-[14px] text-[#64748B] mt-1">
            {viewMode === "directory"
              ? "Manage student records, review join requests (by College Code & CV), and track placement activity."
              : "Add or remove students, configure required student details, and create a custom institutional CV format."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === "directory" ? (
            <button
              onClick={() => setViewMode("cvBuilder")}
              className="ph-btn-primary px-4 py-2"
            >
              <Sliders className="w-4 h-4" /> Manage Students &amp; CVs
            </button>
          ) : (
            <button
              onClick={() => setViewMode("directory")}
              className="ph-btn-secondary px-4 py-2 text-[13px]"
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
          <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-bold text-[#14233B]">
                <UserPlus className="w-4 h-4 text-[#0756D9]" />
                Student Requests (Joined via College Name / Code &amp; CV)
              </div>
              <span className="text-xs font-semibold text-[#0756D9] bg-[#DCEBFC]/60 px-2.5 py-0.5 rounded-full">
                {(data.joinRequests || []).filter((r: any) => r.status === "Pending").length} Pending
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase">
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
                        <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#14233B]">{jr.student_name}</div>
                          <div className="text-[11px] text-slate-400">{jr.enrollment_no}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div>{jr.department_code} • {jr.course_name}</div>
                          {(jr.semester || jr.admission_year) && (
                            <div className="text-[11px] text-slate-400">
                              {[jr.semester, jr.admission_year ? `Batch ${jr.admission_year}` : ""].filter(Boolean).join(" • ")}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-medium text-[#0756D9]">{jr.entered_college_query}</td>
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
                                  className="px-2.5 py-1.5 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white font-semibold inline-flex items-center gap-1"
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
                              className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] text-slate-700 hover:bg-slate-50 font-semibold"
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
          <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, enrollment ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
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
                      ? "bg-[#0756D9] text-white border-[#0756D9]"
                      : "bg-white text-slate-600 border-[#D8E3F0] hover:bg-slate-50"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] uppercase">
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
                        <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#14233B]">{s.full_name}</div>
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
                              className="p-1.5 rounded-lg border border-[#D8E3F0] hover:bg-slate-50 text-[#0756D9]"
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
        /* Manage Students & CVs View matching Reference Design */
        <div className="space-y-5">
          {/* 3 Top Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => {
                setBulkMode(false);
                setAddModalOpen(true);
              }}
              className="p-4 rounded-[14px] bg-white border border-[#D8E3F0] shadow-card hover:border-[#0756D9] text-left flex items-center gap-3.5 transition"
            >
              <span className="w-11 h-11 rounded-[10px] bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-[15px] text-[#14233B]">Add Students</div>
                <div className="text-xs text-[#64748B] mt-0.5 leading-snug">
                  Add new students to the system (manual or bulk upload)
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRemoveModalOpen(true)}
              className="p-4 rounded-[14px] bg-white border border-[#D8E3F0] shadow-card hover:border-[#0756D9] text-left flex items-center gap-3.5 transition"
            >
              <span className="w-11 h-11 rounded-[10px] bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0">
                <UserMinus className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-[15px] text-[#14233B]">Remove Students</div>
                <div className="text-xs text-[#64748B] mt-0.5 leading-snug">
                  Remove existing students from the college ({studentsList.length})
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setManageTab("builder");
                setTimeout(() => cvBuilderRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
              }}
              className="p-4 rounded-[14px] bg-[#DCEBFC]/50 border border-[#BFD7F8] shadow-card hover:border-[#0756D9] text-left flex items-center gap-3.5 transition"
            >
              <span className="w-11 h-11 rounded-[10px] bg-[#0756D9] text-white flex items-center justify-center shrink-0 shadow-sm">
                <FileText className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-[15px] text-[#14233B]">Create Institutional CV</div>
                <div className="text-xs text-[#14233B]/80 mt-0.5 leading-snug">
                  Design and manage your college&apos;s CV format for students.
                </div>
              </div>
            </button>
          </div>

          {/* 3 Navigation Pills matching Reference Screenshot */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 whitespace-nowrap">
            {[
              { key: "required", label: "Required Details", icon: <List className="w-4 h-4" /> },
              { key: "builder", label: "Institutional CV Builder", icon: <Layers className="w-4 h-4" /> },
              { key: "settings", label: "Settings", icon: <Settings className="w-4 h-4" /> },
            ].map((t) => {
              const active = manageTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setManageTab(t.key as any)}
                  className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold border transition inline-flex items-center gap-2 shrink-0 ${
                    active
                      ? "bg-[#0756D9] text-white border-[#0756D9] shadow-sm"
                      : "bg-white text-[#14233B] border-[#D8E3F0] hover:bg-[#EDF4FD]"
                  }`}
                >
                  <span className={active ? "text-white" : "text-[#0756D9]"}>{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {manageTab !== "settings" && (
            <>
              <div ref={cvBuilderRef} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Card: Required Student Details */}
                {manageTab === "required" && (
                  <div className="lg:col-span-5 ph-card p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <List className="w-5 h-5 text-[#0756D9] shrink-0" />
                          <h3 className="text-[16px] font-bold text-[#14233B]">Required Student Details</h3>
                          <Info className="w-4 h-4 text-[#64748B] shrink-0" />
                        </div>
                        <p className="text-xs text-[#64748B] mt-1">
                          Select and manage the fields that students must fill while registering their profile.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAddFieldOpen((v) => !v)}
                        className="ph-btn-neutral px-3 py-1.5 text-xs shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#0756D9]" /> Add Field
                      </button>
                    </div>

                    {addFieldOpen && (
                      <div className="p-3 rounded-xl bg-[#EDF4FD]/70 border border-[#D8E3F0] flex flex-col sm:flex-row gap-2">
                        <input
                          value={newFieldName}
                          onChange={(e) => setNewFieldName(e.target.value)}
                          placeholder="Field name (e.g., LinkedIn URL)"
                          className="flex-1 px-3 py-1.5 rounded-lg border border-[#D8E3F0] bg-white text-xs"
                        />
                        <select
                          value={newFieldType}
                          onChange={(e) => setNewFieldType(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] text-xs bg-white"
                        >
                          <option>Text</option>
                          <option>Dropdown</option>
                          <option>Year</option>
                          <option>Number</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!newFieldName.trim()) return;
                            setReqFields([
                              ...reqFields,
                              {
                                id: `f-${Date.now()}`,
                                fieldName: newFieldName.trim(),
                                fieldType: newFieldType,
                                required: true,
                              },
                            ]);
                            setNewFieldName("");
                            setAddFieldOpen(false);
                          }}
                          className="ph-btn-primary px-3.5 py-1.5 text-xs"
                        >
                          Add
                        </button>
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-[12px] border border-[#D8E3F0]">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-[#EDF4FD] border-b border-[#D8E3F0] text-[11.5px] font-semibold text-[#14233B]">
                            <th className="py-2.5 px-3 w-12">#</th>
                            <th className="py-2.5 px-2">Field Name</th>
                            <th className="py-2.5 px-2">Field Type</th>
                            <th className="py-2.5 px-2 text-center">Required</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D8E3F0]/70 bg-white">
                          {reqFields.map((f, idx) => (
                            <tr
                              key={f.id || idx}
                              draggable
                              onDragStart={() => setDragFieldIdx(idx)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (dragFieldIdx === null || dragFieldIdx === idx) return;
                                const next = [...reqFields];
                                const [moved] = next.splice(dragFieldIdx, 1);
                                next.splice(idx, 0, moved);
                                setReqFields(next);
                                setDragFieldIdx(null);
                              }}
                              className="hover:bg-[#EAF3FF]/40"
                            >
                              <td className="py-2.5 px-3 text-[#64748B] font-medium">
                                <span className="inline-flex items-center gap-1.5 cursor-grab">
                                  <GripVertical className="w-3.5 h-3.5 text-[#64748B]/70" />
                                  <span>{idx + 1}</span>
                                </span>
                              </td>
                              <td className="py-2.5 px-2">
                                {editingFieldIdx === idx ? (
                                  <input
                                    autoFocus
                                    value={f.fieldName}
                                    onChange={(e) =>
                                      setReqFields(
                                        reqFields.map((x, i) =>
                                          i === idx ? { ...x, fieldName: e.target.value } : x
                                        )
                                      )
                                    }
                                    onBlur={() => setEditingFieldIdx(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        setEditingFieldIdx(null);
                                      }
                                    }}
                                    className="w-full px-2 py-1 rounded border border-[#0756D9] text-xs font-semibold text-[#14233B]"
                                  />
                                ) : (
                                  <span className="font-semibold text-[#14233B]">{f.fieldName}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#D8E3F0] bg-[#F8FAFC] text-[#14233B] text-[11px] font-medium">
                                  {f.fieldType === "Dropdown" ? (
                                    <ChevronDown className="w-3 h-3 text-[#64748B]" />
                                  ) : f.fieldType === "Year" ? (
                                    <Calendar className="w-3 h-3 text-[#64748B]" />
                                  ) : (
                                    <span className="font-bold text-[10px] text-[#64748B]">T</span>
                                  )}
                                  <select
                                    value={f.fieldType || "Text"}
                                    onChange={(e) =>
                                      setReqFields(
                                        reqFields.map((x, i) =>
                                          i === idx ? { ...x, fieldType: e.target.value } : x
                                        )
                                      )
                                    }
                                    className="bg-transparent border-0 p-0 text-[11px] font-medium text-[#14233B] focus:ring-0"
                                  >
                                    <option value="Text">Text</option>
                                    <option value="Dropdown">Dropdown</option>
                                    <option value="Year">Year</option>
                                    <option value="Number">Number</option>
                                  </select>
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <PillToggle
                                  checked={Boolean(f.required)}
                                  label={`Toggle required for ${f.fieldName}`}
                                  onChange={(nextVal) =>
                                    setReqFields(
                                      reqFields.map((x, i) => (i === idx ? { ...x, required: nextVal } : x))
                                    )
                                  }
                                />
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    title="Edit field"
                                    onClick={() => setEditingFieldIdx(editingFieldIdx === idx ? null : idx)}
                                    className="text-[#14233B] hover:text-[#0756D9]"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Delete field"
                                    onClick={() => setReqFields(reqFields.filter((_, i) => i !== idx))}
                                    className="text-[#DC2626] hover:text-red-700"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Right Card: Create Institutional CV */}
                <div className={`${manageTab === "builder" ? "lg:col-span-12" : "lg:col-span-7"} ph-card p-5 space-y-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-[#0756D9] shrink-0" />
                        <h3 className="text-[16px] font-bold text-[#14233B]">Create Institutional CV</h3>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">
                        Customize your college&apos;s CV format by adding, removing, and reordering sections.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCvPreviewModalOpen(true)}
                      className="ph-btn-neutral px-3 py-1.5 text-xs shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0756D9]" /> Preview CV
                    </button>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {/* Left Sub-column: CV Sections */}
                    <div className={`${manageTab === "builder" ? "xl:col-span-4" : "xl:col-span-5"} space-y-2.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14233B]">
                          CV Sections <Info className="w-3.5 h-3.5 text-[#64748B]" />
                        </span>
                        <button
                          type="button"
                          onClick={() => setAddSectionOpen((v) => !v)}
                          className="ph-btn-neutral px-2.5 py-1 text-[11.5px]"
                        >
                          <Plus className="w-3 h-3 text-[#0756D9]" /> Add Section
                        </button>
                      </div>

                      {addSectionOpen && (
                        <div className="p-2.5 rounded-xl bg-[#EDF4FD]/70 border border-[#D8E3F0] flex gap-2">
                          <input
                            value={newSectionTitle}
                            onChange={(e) => setNewSectionTitle(e.target.value)}
                            placeholder="Section title..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newSectionTitle.trim()) return;
                              const key = newSectionTitle.toLowerCase().replace(/[^a-z0-9]/g, "_");
                              setCvSections([
                                ...cvSections,
                                { id: `s-${Date.now()}`, key, title: newSectionTitle.trim(), enabled: true },
                              ]);
                              setNewSectionTitle("");
                              setAddSectionOpen(false);
                            }}
                            className="ph-btn-primary px-3 py-1.5 text-xs shrink-0"
                          >
                            Add
                          </button>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        {cvSections.map((sec, idx) => (
                          <div
                            key={sec.id || idx}
                            draggable
                            onDragStart={() => setDragSectionIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragSectionIdx === null || dragSectionIdx === idx) return;
                              const next = [...cvSections];
                              const [moved] = next.splice(dragSectionIdx, 1);
                              next.splice(idx, 0, moved);
                              setCvSections(next);
                              setDragSectionIdx(null);
                            }}
                            className="px-2.5 py-2 rounded-[10px] border border-[#D8E3F0] bg-white flex items-center justify-between gap-2 text-xs hover:border-[#BFD7F8] transition"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <GripVertical className="w-3.5 h-3.5 text-[#64748B]/70 cursor-grab shrink-0" />
                              {editingSectionIdx === idx ? (
                                <input
                                  autoFocus
                                  value={sec.title}
                                  onChange={(e) =>
                                    setCvSections(
                                      cvSections.map((x, i) =>
                                        i === idx ? { ...x, title: e.target.value } : x
                                      )
                                    )
                                  }
                                  onBlur={() => setEditingSectionIdx(null)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      setEditingSectionIdx(null);
                                    }
                                  }}
                                  className="w-full px-2 py-0.5 rounded border border-[#0756D9] text-xs font-semibold text-[#14233B]"
                                />
                              ) : (
                                <span className="font-semibold text-[#14233B] truncate">{sec.title}</span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <PillToggle
                                checked={Boolean(sec.enabled)}
                                label={`Enable ${sec.title} section`}
                                onChange={(nextVal) =>
                                  setCvSections(
                                    cvSections.map((x, i) => (i === idx ? { ...x, enabled: nextVal } : x))
                                  )
                                }
                              />
                              <button
                                type="button"
                                title="Rename section"
                                onClick={() => setEditingSectionIdx(editingSectionIdx === idx ? null : idx)}
                                className="text-[#14233B] hover:text-[#0756D9]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete section"
                                onClick={() => setCvSections(cvSections.filter((_, i) => i !== idx))}
                                className="text-[#DC2626] hover:text-red-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Sub-column: Enlarged Institutional CV Preview */}
                    <div className={`${manageTab === "builder" ? "xl:col-span-8" : "xl:col-span-7"} space-y-2.5`}>
                      <div className="text-[13px] font-bold text-[#14233B]">CV Preview (Institutional Format)</div>
                      <div className="rounded-[14px] border border-[#D8E3F0] bg-white shadow-card overflow-hidden min-h-[540px] flex flex-col">
                        {/* Dark Navy Institutional CV Header Banner */}
                        <div className="bg-[#082F63] text-white p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#DCEBFC]/20 border border-white/30 flex items-center justify-center font-bold text-sm sm:text-base text-white shrink-0">
                              YN
                            </div>
                            <div className="min-w-0">
                              <div className="text-[16px] sm:text-[18px] font-bold leading-tight truncate">Your Name</div>
                              <div className="text-[11.5px] sm:text-[12px] text-[#DCEBFC]/90 leading-snug mt-0.5 truncate">
                                Course | Department
                              </div>
                              <div className="text-[11px] text-[#DCEBFC]/80 leading-snug truncate">
                                {user?.profile?.college_name || "Your Institute"}
                              </div>
                            </div>
                          </div>
                          <div className="text-left sm:text-right text-[10.5px] sm:text-[11px] text-[#DCEBFC]/90 space-y-1 shrink-0">
                            <div className="flex items-center sm:justify-end gap-1.5">
                              <Mail className="w-3 h-3 shrink-0" /> <span>student@college.edu</span>
                            </div>
                            <div className="flex items-center sm:justify-end gap-1.5">
                              <Phone className="w-3 h-3 shrink-0" /> <span>+91 98765 43210</span>
                            </div>
                            <div className="flex items-center sm:justify-end gap-1.5">
                              <MapPin className="w-3 h-3 shrink-0" /> <span>City, State</span>
                            </div>
                          </div>
                        </div>

                        {/* Live Preview Sections Skeleton */}
                        <div className="p-4 sm:p-6 space-y-4 bg-white flex-1">
                          {cvSections.filter((s) => s.enabled).length === 0 ? (
                            <div className="py-12 text-center text-xs text-[#64748B]">
                              Enable at least one CV section to preview format.
                            </div>
                          ) : (
                            cvSections
                              .filter((s) => s.enabled)
                              .map((sec) => (
                                <div key={sec.id || sec.key} className="space-y-2 pb-1 border-b border-[#D8E3F0]/45 last:border-b-0">
                                  <div className="flex items-center gap-2 text-[12.5px] sm:text-[13px] font-bold text-[#082F63]">
                                    <span className="w-2 h-2 rotate-45 bg-[#0756D9] inline-block shrink-0" />
                                    <span>{sec.title}</span>
                                  </div>
                                  {sec.key === "education" ? (
                                    <div className="grid grid-cols-4 gap-2 pl-4">
                                      <div className="h-2.5 rounded bg-[#D8E3F0]" />
                                      <div className="h-2.5 rounded bg-[#D8E3F0]" />
                                      <div className="h-2.5 rounded bg-[#D8E3F0]" />
                                      <div className="h-2.5 rounded bg-[#D8E3F0]" />
                                      <div className="h-2 rounded bg-[#EAF3FF]" />
                                      <div className="h-2 rounded bg-[#EAF3FF]" />
                                      <div className="h-2 rounded bg-[#EAF3FF]" />
                                      <div className="h-2 rounded bg-[#EAF3FF]" />
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5 pl-4">
                                      <div className="h-2.5 w-11/12 rounded bg-[#E2E8F0]" />
                                      <div className="h-2 w-4/5 rounded bg-[#EDF4FD]" />
                                    </div>
                                  )}
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Footer Buttons matching Reference Screenshot */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setReqFields(DEFAULT_REQUIRED_FIELDS);
                    setCvSections(DEFAULT_CV_SECTIONS);
                    toast("Reset fields & CV sections to default. Click Save Changes to apply.");
                  }}
                  className="ph-btn-neutral px-4 py-2 text-[13px]"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0756D9]" /> Reset to Default
                </button>
                <button
                  type="button"
                  onClick={handleSaveCvConfig}
                  className="ph-btn-primary px-5 py-2 text-[13px]"
                >
                  <Save className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </>
          )}

          {manageTab === "settings" && (
            <div className="ph-card p-5 sm:p-6 space-y-4">
              <h3 className="font-bold text-[#14233B]">Student Registration &amp; College Code Settings</h3>
              <p className="text-xs text-[#64748B]">
                Share this unique generated College Code with your students so they can connect to your college via{" "}
                <strong>College / Institute</strong>.
              </p>
              <div className="p-4 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0756D9]">Generated College Code</div>
                  <div className="text-2xl font-extrabold tracking-widest text-[#14233B] mt-1">{data.collegeCode}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(data.collegeCode);
                      toast(`Copied College Code: ${data.collegeCode}`);
                    }}
                    className="ph-btn-secondary px-3.5 py-2 text-xs"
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
                    className="ph-btn-primary px-3.5 py-2 text-xs"
                  >
                    Regenerate Code
                  </button>
                </div>
              </div>
            </div>
          )}

          <Modal
            open={cvPreviewModalOpen}
            onClose={() => setCvPreviewModalOpen(false)}
            title="Institutional CV Format Preview"
            maxWidth="max-w-3xl"
          >
            <CvPreviewCard
              sections={cvSections}
              cvData={{
                personal: {
                  fullName: "Your Name",
                  email: "student@institute.edu",
                  mobile: "+91 98765 43210",
                  city: "Bhopal",
                  state: "MP",
                },
                education: [
                  { qualification: "B.Tech (CSE)", institute: user?.profile?.college_name || "Institute", year: "2026", score: "8.4 CGPA" },
                ],
                skills: ["Java", "Python", "React", "SQL"],
                projects: [{ title: "Campus Placement Portal", description: "Enterprise placement workflow application." }],
                internships: [{ role: "Software Intern", company: "TechCorp", duration: "6 Months" }],
                certifications: [{ name: "Cloud Fundamentals", issuer: "AWS" }],
                achievements: ["Academic Top 5%"],
              }}
            />
          </Modal>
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
            className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-[#D8E3F0] rounded-xl">
            {studentsList
              .filter((s: any) => `${s.full_name} ${s.enrollment_no}`.toLowerCase().includes(removeSearch.toLowerCase()))
              .map((s: any) => (
                <div key={s.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#14233B]">{s.full_name}</div>
                    <div className="text-[11px] text-[#64748B]">{s.enrollment_no} • {s.department_code}</div>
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
              className={`px-3 py-1.5 rounded-lg font-semibold ${!bulkMode ? "bg-[#0756D9] text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Single Student
            </button>
            <button
              type="button"
              onClick={() => setBulkMode(true)}
              className={`px-3 py-1.5 rounded-lg font-semibold ${bulkMode ? "bg-[#0756D9] text-white" : "bg-slate-100 text-slate-700"}`}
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
                  placeholder="Full Name, Email, Roll No, Branch, CGPA"
                  className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] font-mono"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roll / Enrollment No *</label>
                  <input
                    required
                    value={newStudent.enrollmentNo}
                    onChange={(e) => setNewStudent({ ...newStudent, enrollmentNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={newStudent.departmentCode}
                    onChange={(e) => setNewStudent({ ...newStudent, departmentCode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CGPA</label>
                  <input
                    value={newStudent.cgpa}
                    onChange={(e) => setNewStudent({ ...newStudent, cgpa: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#D8E3F0] font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0756D9] text-white font-semibold">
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
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#D8E3F0] text-xs"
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
                      className="px-4 py-2 rounded-lg bg-[#0756D9] text-white text-xs font-semibold"
                    >
                      Accept Student
                    </button>
                  </>
                )}
                <button
                  onClick={() => setViewJoinRequest(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold"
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
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-[#D8E3F0] text-xs">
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
