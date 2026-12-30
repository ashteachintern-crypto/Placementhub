"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Star,
  Plus,
  FileText,
  Users,
  Building2,
  GraduationCap,
  CheckCircle2,
  BarChart3,
  Eye,
  Copy,
  Edit3,
  Trash2,
  Send,
  Save,
  ArrowLeft,
  Download,
  MessageSquarePlus,
  ClipboardCheck,
  ChevronDown,
  RotateCcw,
  GripVertical,
  Settings,
  Calendar,
  ArrowLeftRight,
  Mail,
  Search,
  Power,
  ChevronRight,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KpiCard,
  Modal,
  PaginationBar,
  StatusBadge,
  SvgDonutChart,
  SvgLineChart,
  exportRowsToCsv,
  useToast,
} from "@/components/ui";

type BuilderStep = "list" | "builder" | "selectAudience" | "analytics";
type AudienceChoice = "students" | "companies" | "both";

function ToggleSwitch({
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
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked ? "bg-[#1D63ED]" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function CollegeFeedbackPage() {
  const { toast } = useToast();
  const [step, setStep] = useState<BuilderStep>("list");
  const [listTab, setListTab] = useState<"forms" | "direct">("forms");
  const [forms, setForms] = useState<any[]>([]);
  const [directFeedbacks, setDirectFeedbacks] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});

  // List filters matching Image 1
  const [search, setSearch] = useState("");
  const [timeFilter, setTimeFilter] = useState("All Time");
  const [audienceFilter, setAudienceFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Form Builder State (matching Image 2)
  const [editingFormId, setEditingFormId] = useState<number | null>(null);
  const [title, setTitle] = useState("Interview & Placement Feedback");
  const [description, setDescription] = useState(
    "Share your feedback about the interview process, student performance, and overall experience with our college."
  );
  const [targetAudience, setTargetAudience] = useState<AudienceChoice>("students");
  const [formType, setFormType] = useState("Interview Feedback");
  const [targetCompanyName, setTargetCompanyName] = useState("");
  const [questions, setQuestions] = useState<any[]>([
    {
      id: "q1",
      order: 1,
      text: "How would you rate your overall interview experience?",
      type: "multiple_choice",
      required: true,
      options: ["Excellent", "Good", "Average", "Poor"],
    },
    {
      id: "q2",
      order: 2,
      text: "Which areas were covered in the interview? (Select all that apply)",
      type: "checkboxes",
      required: true,
      options: ["Technical", "Aptitude", "HR", "Coding", "Others"],
    },
    {
      id: "q3",
      order: 3,
      text: "What was the level of difficulty of the questions?",
      type: "rating",
      required: true,
      options: [],
    },
    {
      id: "q4",
      order: 4,
      text: "Please share your key takeaways and any suggestions for improvement.",
      type: "long_answer",
      required: true,
      options: [],
    },
  ]);
  const [editingOptionQuestionId, setEditingOptionQuestionId] = useState<string | null>(null);
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState("");
  const [oneResponse, setOneResponse] = useState(true);
  const [showSummary, setShowSummary] = useState(false);
  const [sendNotif, setSendNotif] = useState(true);
  const [newQuestionType, setNewQuestionType] = useState("multiple_choice");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFormSnapshot, setPreviewFormSnapshot] = useState<{
    title: string;
    description: string;
    audience: string;
    questions: any[];
  } | null>(null);

  // Step 2: Select Students &/or Companies State
  const [eligibleStudents, setEligibleStudents] = useState<any[]>([]);
  const [eligibleCompanies, setEligibleCompanies] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<number[]>([]);
  const [stuDeptFilter, setStuDeptFilter] = useState("All");
  const [audienceSearch, setAudienceSearch] = useState("");

  // Step 3: Analytics State
  const [analytics, setAnalytics] = useState<any>(null);
  const [selectedResponse, setSelectedResponse] = useState<any>(null);

  // Direct Feedback Modal (College -> Student / Company)
  const [directModalOpen, setDirectModalOpen] = useState(false);
  const [directForm, setDirectForm] = useState({
    targetScope: "student",
    targetStudentId: "",
    targetCompanyId: "",
    overallExperience: "Excellent",
    rating: 5,
    comments: "",
  });

  const loadForms = useCallback(async () => {
    try {
      const res = await apiFetch<{ forms: any[]; directFeedbacks: any[]; kpis: any }>("/feedback/forms");
      setForms(res.forms || []);
      setDirectFeedbacks(res.directFeedbacks || []);
      setKpis(res.kpis || {});
    } catch (err: any) {
      toast(err.message || "Failed to load feedback forms", "error");
    }
  }, [toast]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const loadAudienceOptions = async (formId = 0) => {
    const res = await apiFetch<{ students: any[]; companies: any[] }>(`/feedback/forms/${formId}/eligible-students`);
    setEligibleStudents(res.students || []);
    setEligibleCompanies(res.companies || []);
    return res;
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const startNewForm = () => {
    setEditingFormId(null);
    setTitle("Interview & Placement Feedback");
    setDescription(
      "Share your feedback about the interview process, student performance, and overall experience with our college."
    );
    setTargetAudience("students");
    setSelectedStudentIds([]);
    setSelectedCompanyIds([]);
    setEditingOptionQuestionId(null);
    setQuestions([
      {
        id: "q1",
        order: 1,
        text: "How would you rate your overall interview experience?",
        type: "multiple_choice",
        required: true,
        options: ["Excellent", "Good", "Average", "Poor"],
      },
      {
        id: "q2",
        order: 2,
        text: "Which areas were covered in the interview? (Select all that apply)",
        type: "checkboxes",
        required: true,
        options: ["Technical", "Aptitude", "HR", "Coding", "Others"],
      },
      {
        id: "q3",
        order: 3,
        text: "What was the level of difficulty of the questions?",
        type: "rating",
        required: true,
        options: [],
      },
      {
        id: "q4",
        order: 4,
        text: "Please share your key takeaways and any suggestions for improvement.",
        type: "long_answer",
        required: true,
        options: [],
      },
    ]);
    setStep("builder");
    scrollToTop();
  };

  const openEditForm = (f: any) => {
    setOpenMenuId(null);
    setEditingFormId(f.id);
    setTitle(f.title);
    setDescription(f.description || "");
    setTargetAudience((f.target_audience as AudienceChoice) || "students");
    setFormType(f.form_type || "Interview Feedback");
    setTargetCompanyName(f.target_company_name || "");
    setQuestions(Array.isArray(f.questions) ? f.questions : []);
    setOneResponse(Boolean(f.one_response_per_student));
    setShowSummary(Boolean(f.show_response_summary));
    setSendNotif(Boolean(f.send_notification));
    setHasDeadline(Boolean(f.deadline));
    setDeadline(f.deadline ? String(f.deadline).slice(0, 10) : "");
    setEditingOptionQuestionId(null);
    setStep("builder");
    scrollToTop();
  };

  const toggleFormStatus = async (f: any) => {
    setOpenMenuId(null);
    const nextStatus = f.status === "Closed" ? "Published" : "Closed";
    try {
      await apiFetch(`/feedback/forms/${f.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      toast(`Form ${nextStatus === "Closed" ? "closed" : "reopened"}!`);
      loadForms();
    } catch (err: any) {
      toast(err.message || "Failed to update status", "error");
    }
  };

  const openSelectAudience = async (formId?: number | null) => {
    const idToUse = formId || editingFormId || 0;
    try {
      const res = await loadAudienceOptions(idToUse);
      const preStudents = (res.students || []).filter((s) => s.is_assigned).map((s) => s.id);
      const preCompanies = (res.companies || []).filter((c) => c.is_assigned).map((c) => c.id);
      setSelectedStudentIds(preStudents.length > 0 ? preStudents : (res.students || []).map((s) => s.id));
      setSelectedCompanyIds(preCompanies.length > 0 ? preCompanies : (res.companies || []).map((c) => c.id));
      setStep("selectAudience");
      scrollToTop();
    } catch (err: any) {
      toast(err.message || "Failed to load target audience", "error");
    }
  };

  const saveOrPublishForm = async (status: "Draft" | "Published") => {
    try {
      let sIds = selectedStudentIds;
      let cIds = selectedCompanyIds;
      if (status === "Published" && sIds.length === 0 && cIds.length === 0) {
        const res = await loadAudienceOptions(editingFormId || 0);
        if (targetAudience === "students" || targetAudience === "both") sIds = (res.students || []).map((s) => s.id);
        if (targetAudience === "companies" || targetAudience === "both") cIds = (res.companies || []).map((c) => c.id);
      }
      const payload = {
        title,
        description,
        formType,
        targetAudience,
        targetCompanyName,
        departmentFilter: stuDeptFilter === "All" ? "All Departments" : stuDeptFilter,
        questions,
        deadline: hasDeadline && deadline ? deadline : null,
        oneResponsePerStudent: oneResponse,
        showResponseSummary: showSummary,
        sendNotification: sendNotif,
        status,
        assignedStudentIds: sIds,
        assignedCompanyIds: cIds,
      };
      if (editingFormId) {
        await apiFetch(`/feedback/forms/${editingFormId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        const res = await apiFetch<{ form: any }>("/feedback/forms", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setEditingFormId(res.form.id);
      }
      toast(status === "Published" ? `Feedback form published to ${targetAudience}!` : "Saved as draft!");
      setStep("list");
      loadForms();
    } catch (err: any) {
      toast(err.message || "Failed to save form", "error");
    }
  };

  const openAnalytics = async (formId: number) => {
    setOpenMenuId(null);
    try {
      const res = await apiFetch(`/feedback/forms/${formId}/analytics`);
      setAnalytics(res);
      setStep("analytics");
      scrollToTop();
    } catch (err: any) {
      toast(err.message || "Failed to load analytics", "error");
    }
  };

  const openDirectFeedbackModal = async () => {
    await loadAudienceOptions(0);
    setDirectModalOpen(true);
  };

  const submitDirectFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/feedback/direct", {
        method: "POST",
        body: JSON.stringify(directForm),
      });
      toast("Direct feedback saved!");
      setDirectModalOpen(false);
      setDirectForm({
        targetScope: "student",
        targetStudentId: "",
        targetCompanyId: "",
        overallExperience: "Excellent",
        rating: 5,
        comments: "",
      });
      loadForms();
    } catch (err: any) {
      toast(err.message || "Failed to submit feedback", "error");
    }
  };

  const addQuestion = () => {
    const newId = `q${Date.now()}`;
    setQuestions([
      ...questions,
      {
        id: newId,
        order: questions.length + 1,
        text: "New feedback question",
        type: newQuestionType,
        required: true,
        options:
          newQuestionType === "multiple_choice" || newQuestionType === "checkboxes"
            ? ["Option 1", "Option 2", "Option 3"]
            : [],
      },
    ]);
  };

  const duplicateQuestion = (q: any) => {
    const copy = {
      ...q,
      id: `q${Date.now()}`,
      options: Array.isArray(q.options) ? [...q.options] : [],
    };
    setQuestions([...questions, copy]);
  };

  const companyOptions = useMemo(
    () => Array.from(new Set(forms.map((f) => f.target_company_name).filter(Boolean))),
    [forms]
  );

  const filteredForms = useMemo(() => {
    return forms.filter((f) => {
      if (audienceFilter !== "All" && (f.target_audience || "students") !== audienceFilter) return false;
      if (companyFilter !== "All" && (f.target_company_name || "") !== companyFilter) return false;
      if (timeFilter !== "All Time") {
        const created = new Date(f.created_at).getTime();
        const days = timeFilter === "Last 7 Days" ? 7 : 30;
        if (Date.now() - created > days * 86400000) return false;
      }
      if (search && !`${f.title} ${f.description || ""}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [forms, audienceFilter, companyFilter, timeFilter, search]);

  const pageSize = 5;
  const paginatedForms = filteredForms.slice((page - 1) * pageSize, page * pageSize);

  const filteredEligibleStudents = eligibleStudents.filter((s) => {
    if (stuDeptFilter !== "All" && s.department_code !== stuDeptFilter) return false;
    if (audienceSearch && !`${s.full_name} ${s.enrollment_no}`.toLowerCase().includes(audienceSearch.toLowerCase()))
      return false;
    return true;
  });

  const filteredEligibleCompanies = eligibleCompanies.filter((c) => {
    if (audienceSearch && !`${c.company_name} ${c.industry}`.toLowerCase().includes(audienceSearch.toLowerCase()))
      return false;
    return true;
  });

  const audienceLabel =
    targetAudience === "students"
      ? "Students"
      : targetAudience === "companies"
      ? "Companies"
      : "Both (Students & Companies)";

  const audienceCount =
    targetAudience === "students"
      ? selectedStudentIds.length
      : targetAudience === "companies"
      ? selectedCompanyIds.length
      : selectedStudentIds.length + selectedCompanyIds.length;

  const activePreview = previewFormSnapshot || {
    title,
    description,
    audience: audienceLabel,
    questions,
  };

  return (
    <div className="space-y-6">
      {step === "list" && (
        <>
          {/* Header matching Image 1 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="ph-breadcrumb">College Panel / Feedback</div>
              <div className="flex items-center gap-2.5 mt-1">
                <span className="p-2 rounded-xl bg-[#EDF4FF] text-[#1D63ED]">
                  <ClipboardCheck className="w-5 h-5" />
                </span>
                <h1 className="ph-page-title">Feedback Forms</h1>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Create feedback forms, assign them to selected students or companies, and view responses with analytics.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={openDirectFeedbackModal}
                className="ph-btn-secondary px-3.5 py-2.5 text-xs"
              >
                <MessageSquarePlus className="w-4 h-4 text-[#1D63ED]" /> Give Direct Feedback
              </button>
              <button
                onClick={startNewForm}
                className="ph-btn-primary px-4 py-2.5 text-xs"
              >
                <Plus className="w-4 h-4" /> Create New Form
              </button>
            </div>
          </div>

          {/* 4 KPI Cards matching Image 1 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiCard icon={<FileText className="w-5 h-5" />} value={kpis.totalForms ?? 0} label="Total Forms" tone="blue" />
            <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalAssigned ?? 0} label="Total Assigned" tone="purple" />
            <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.totalSubmitted ?? 0} label="Total Submitted" tone="green" />
            <KpiCard
              icon={<BarChart3 className="w-5 h-5" />}
              value={`${kpis.overallResponseRate ?? 0}%`}
              label="Overall Response Rate"
              tone="indigo"
            />
          </div>

          {/* Sub-switch for Forms vs Direct Feedback */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setListTab("forms")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                listTab === "forms"
                  ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                  : "bg-white text-slate-700 border-[#E2E8F0] hover:bg-slate-50"
              }`}
            >
              Feedback Forms ({forms.length})
            </button>
            <button
              onClick={() => setListTab("direct")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                listTab === "direct"
                  ? "bg-[#1D63ED] text-white border-[#1D63ED]"
                  : "bg-white text-slate-700 border-[#E2E8F0] hover:bg-slate-50"
              }`}
            >
              Direct Feedback from Companies &amp; College ({directFeedbacks.length})
            </button>
          </div>

          {listTab === "forms" ? (
            <div className="ph-card p-5 space-y-4">
              {/* Toolbar matching Image 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search feedback forms..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-xs"
                  />
                </div>
                <select
                  value={timeFilter}
                  onChange={(e) => {
                    setTimeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                >
                  <option>All Time</option>
                  <option>Last 7 Days</option>
                  <option>Last 30 Days</option>
                </select>
                <select
                  value={audienceFilter}
                  onChange={(e) => {
                    setAudienceFilter(e.target.value);
                    setPage(1);
                  }}
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                >
                  <option value="All">All Audiences</option>
                  <option value="students">Students</option>
                  <option value="companies">Companies</option>
                  <option value="both">Both (Students &amp; Companies)</option>
                </select>
                <select
                  value={companyFilter}
                  onChange={(e) => {
                    setCompanyFilter(e.target.value);
                    setPage(1);
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                >
                  <option value="All">All Drives / Companies</option>
                  {companyOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setTimeFilter("All Time");
                    setAudienceFilter("All");
                    setCompanyFilter("All");
                    setPage(1);
                  }}
                  className="sm:col-span-1 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              {/* Form List Rows matching Image 1 */}
              <div className="space-y-3">
                {paginatedForms.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-[#E2E8F0] rounded-xl">
                    No matching feedback forms found.
                  </div>
                ) : (
                  paginatedForms.map((f) => (
                    <div
                      key={f.id}
                      className="p-4 rounded-xl border border-[#E2E8F0] hover:border-blue-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative"
                    >
                      <div className="flex items-start gap-3.5 max-w-md">
                        <div className="w-11 h-11 rounded-xl bg-[#EDF4FF] text-[#1D63ED] flex items-center justify-center shrink-0">
                          {f.target_audience === "companies" ? (
                            <Building2 className="w-5 h-5" />
                          ) : (
                            <ClipboardCheck className="w-5 h-5" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#0F172A]">{f.title}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8F1FF] text-[#1D63ED] capitalize">
                              {f.target_audience || "students"}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1">{f.description}</div>
                          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                            <span>Created: {new Date(f.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
                            <span>|</span>
                            <span>
                              Assigned:{" "}
                              {f.assigned_students_count > 0 ? `${f.assigned_students_count} Students` : ""}
                              {f.assigned_students_count > 0 && f.assigned_companies_count > 0 ? " & " : ""}
                              {f.assigned_companies_count > 0 ? `${f.assigned_companies_count} Companies` : ""}
                              {f.assigned_count === 0 ? "0 Recipients" : ""}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-6 text-xs">
                        <div>
                          <div className="text-slate-400 text-[11px]">Assigned</div>
                          <div className="font-bold text-[#0F172A] inline-flex items-center gap-1 mt-0.5">
                            <Users className="w-3.5 h-3.5 text-[#1D63ED]" /> {f.assigned_count}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Submitted</div>
                          <div className="font-bold text-emerald-700 inline-flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {f.submitted_count}
                          </div>
                        </div>
                        <div className="w-32">
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-400">Response Rate</span>
                            <span className="font-bold text-[#0F172A]">{f.responseRate}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${f.responseRate >= 70 ? "bg-emerald-500" : "bg-[#1D63ED]"}`}
                              style={{ width: `${Math.min(100, f.responseRate)}%` }}
                            />
                          </div>
                        </div>
                        <div className="text-right">
                          <StatusBadge status={f.status} />
                          <div className="text-[10px] text-slate-400 mt-1">
                            {f.status === "Published" ? "Published" : f.status === "Closed" ? "Closed" : "Updated"}:{" "}
                            {new Date(f.published_at || f.created_at).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Actions Dropdown matching Image 1 */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId((prev) => (prev === f.id ? null : f.id))}
                          className="px-3.5 py-2 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          Actions <ChevronDown className="w-3.5 h-3.5" />
                        </button>

                        {openMenuId === f.id && (
                          <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-[#E2E8F0] shadow-xl py-1.5 z-30 text-xs">
                            <button
                              type="button"
                              onClick={() => openEditForm(f)}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D63ED] flex items-center gap-2 font-medium"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit Form
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setPreviewFormSnapshot({
                                  title: f.title,
                                  description: f.description || "",
                                  audience: f.target_audience || "students",
                                  questions: Array.isArray(f.questions) ? f.questions : [],
                                });
                                setPreviewOpen(true);
                              }}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D63ED] flex items-center gap-2 font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview Form
                            </button>
                            <button
                              type="button"
                              onClick={() => openAnalytics(f.id)}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D63ED] flex items-center gap-2 font-medium"
                            >
                              <BarChart3 className="w-3.5 h-3.5" /> View Analytics
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null);
                                await apiFetch(`/feedback/forms/${f.id}/duplicate`, { method: "POST" });
                                toast("Form duplicated!");
                                loadForms();
                              }}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D63ED] flex items-center gap-2 font-medium"
                            >
                              <Copy className="w-3.5 h-3.5" /> Duplicate Form
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFormStatus(f)}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-rose-50 hover:text-rose-600 flex items-center gap-2 font-medium border-t border-slate-100 mt-1 pt-2"
                            >
                              <Power className="w-3.5 h-3.5" />
                              {f.status === "Closed" ? "Reopen Form" : "Close Form"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <PaginationBar
                total={filteredForms.length}
                page={page}
                pageSize={pageSize}
                onPageChange={setPage}
                label="forms"
              />
            </div>
          ) : (
            <div className="ph-card p-5 space-y-3">
              {directFeedbacks.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No direct feedback entries yet.</p>
              ) : (
                directFeedbacks.map((df) => (
                  <div key={df.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-[#0F172A]">
                        {df.sender_role === "company"
                          ? `From Company: ${df.sender_company_name}`
                          : `From College → ${df.target_student_name || df.target_company_name || "Audience"}`}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#E8F1FF] text-[#1D63ED] font-semibold capitalize">
                          Target: {df.target_scope}
                          {df.target_student_name ? ` (${df.target_student_name})` : ""}
                        </span>
                        <StatusBadge status={df.overall_experience} />
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                          ★ {df.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-700 bg-white p-3 rounded-lg border border-[#E2E8F0]">{df.comments}</p>
                    {Array.isArray(df.areas) && df.areas.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {df.areas.map((a: string) => (
                          <span key={a} className="px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 text-[10px] font-medium">
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {step === "builder" && (
        <>
          {/* Builder Header matching Image 2 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="ph-breadcrumb">Feedback / Create Feedback Form</div>
              <div className="flex items-center gap-2 mt-1">
                <Star className="w-6 h-6 text-[#1D63ED]" />
                <h1 className="ph-page-title">Feedback Form Builder</h1>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Create a custom feedback form for selected audience (Students or Companies).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setStep("list")} className="ph-btn-secondary px-3.5 py-2 text-xs">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                onClick={() => {
                  setPreviewFormSnapshot(null);
                  setPreviewOpen(true);
                }}
                className="px-4 py-2 rounded-xl border border-[#D6E4FF] text-[#1D63ED] bg-white hover:bg-[#EDF4FF] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Eye className="w-4 h-4" /> Live Preview
              </button>
            </div>
          </div>

          {/* Left Builder Sheet (col-span-8) + Right Form Settings (col-span-4) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT SIDE OF SCREEN: Unified Builder Sheet matching Image 2 */}
            <div className="lg:col-span-8 ph-card p-5 space-y-4">
              {/* Top Form Title + Description with Blue Document Icon */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#EDF4FF] text-[#1D63ED] flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Feedback form title"
                    className="w-full text-base sm:text-lg font-bold text-[#0F172A] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
                  />
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Form description..."
                    className="w-full text-xs text-slate-600 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white"
                  />
                </div>
              </div>

              {/* Who will fill this feedback form? * */}
              <div className="px-4 py-3 rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <Users className="w-4 h-4 text-[#1D63ED]" />
                  Who will fill this feedback form? <span className="text-rose-500">*</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "students", label: "Students", icon: <GraduationCap className="w-4 h-4 text-[#1D63ED]" /> },
                      { key: "companies", label: "Companies", icon: <Building2 className="w-4 h-4 text-[#1D63ED]" /> },
                      { key: "both", label: "Both", icon: <Users className="w-4 h-4 text-[#1D63ED]" /> },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTargetAudience(opt.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition ${
                        targetAudience === opt.key
                          ? "bg-white border-[#1D63ED] text-[#1D63ED] shadow-sm ring-1 ring-[#1D63ED]"
                          : "bg-white/80 border-[#E2E8F0] text-slate-600 hover:bg-white"
                      }`}
                    >
                      {opt.icon}
                      {opt.label}
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          targetAudience === opt.key ? "border-[#1D63ED]" : "border-slate-300"
                        }`}
                      >
                        {targetAudience === opt.key && <span className="w-2 h-2 rounded-full bg-[#1D63ED]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Rows (1..N) matching Image 2 */}
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const isEditingOpts = editingOptionQuestionId === q.id;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5 hover:border-blue-200 transition"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-300 shrink-0" />
                          <span className="w-6 h-6 rounded-md bg-[#1D63ED] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            value={q.text}
                            onChange={(e) =>
                              setQuestions(
                                questions.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                              )
                            }
                            className="flex-1 min-w-0 text-xs sm:text-sm font-semibold text-[#0F172A] px-2.5 py-1.5 rounded-lg border border-transparent hover:border-[#E2E8F0] focus:border-[#1D63ED]"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <select
                            value={q.type}
                            onChange={(e) =>
                              setQuestions(
                                questions.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        type: e.target.value,
                                        options:
                                          (e.target.value === "multiple_choice" || e.target.value === "checkboxes") &&
                                          (!item.options || item.options.length === 0)
                                            ? ["Option 1", "Option 2", "Option 3"]
                                            : item.options,
                                      }
                                    : item
                                )
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs bg-white font-medium text-slate-700"
                          >
                            <option value="multiple_choice">Multiple Choice</option>
                            <option value="checkboxes">Checkboxes</option>
                            <option value="rating">Rating</option>
                            <option value="long_answer">Long Answer</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => duplicateQuestion(q)}
                            title="Duplicate question"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1D63ED] hover:bg-[#EDF4FF]"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {(q.type === "multiple_choice" || q.type === "checkboxes") && (
                            <button
                              type="button"
                              onClick={() => setEditingOptionQuestionId(isEditingOpts ? null : q.id)}
                              title="Edit options"
                              className={`p-1.5 rounded-lg transition ${
                                isEditingOpts
                                  ? "bg-[#EDF4FF] text-[#1D63ED]"
                                  : "text-slate-400 hover:text-[#1D63ED] hover:bg-[#EDF4FF]"
                              }`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                            title="Delete question"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Preview or Edit Options matching Image 2 */}
                      {(q.type === "multiple_choice" || q.type === "checkboxes") && (
                        <div className="pl-12 space-y-2">
                          {isEditingOpts ? (
                            <div className="flex flex-wrap gap-2">
                              {(q.options || []).map((opt: string, oi: number) => (
                                <input
                                  key={oi}
                                  value={opt}
                                  onChange={(e) => {
                                    const nextOpts = [...(q.options || [])];
                                    nextOpts[oi] = e.target.value;
                                    setQuestions(
                                      questions.map((item, i) => (i === idx ? { ...item, options: nextOpts } : item))
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-[#D6E4FF] text-xs w-32 bg-white"
                                />
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  const nextOpts = [...(q.options || []), `Option ${(q.options?.length || 0) + 1}`];
                                  setQuestions(
                                    questions.map((item, i) => (i === idx ? { ...item, options: nextOpts } : item))
                                  );
                                }}
                                className="px-2.5 py-1 rounded-lg border border-dashed border-[#1D63ED]/40 text-[#1D63ED] text-xs font-semibold"
                              >
                                + Option
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
                              {(q.options || []).map((opt: string, oi: number) => (
                                <span key={oi} className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`w-3.5 h-3.5 border border-slate-300 bg-white inline-block ${
                                      q.type === "multiple_choice" ? "rounded-full" : "rounded"
                                    }`}
                                  />
                                  {opt}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {q.type === "rating" && (
                        <div className="pl-12 flex items-center gap-2 text-xs text-slate-500">
                          <span className="text-base tracking-wider">
                            <span className="text-amber-400">★★★★</span>
                            <span className="text-slate-300">★</span>
                          </span>
                          <span>(1 = Very Easy, 5 = Very Difficult)</span>
                        </div>
                      )}

                      {q.type === "long_answer" && (
                        <div className="pl-12">
                          <div className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-slate-400">
                            Enter a detailed response...
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Bar inside Left Sheet matching Image 2 */}
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-3.5 py-2 rounded-xl border border-[#D6E4FF] bg-white hover:bg-[#EDF4FF] text-[#1D63ED] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add Question
                  </button>
                  <span className="text-xs text-slate-500 font-medium">Question Type:</span>
                  <select
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs bg-white font-medium text-slate-700"
                  >
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="checkboxes">Checkboxes</option>
                    <option value="rating">Rating</option>
                    <option value="long_answer">Long Answer</option>
                  </select>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => saveOrPublishForm("Draft")}
                    className="px-4 py-2 rounded-xl bg-[#EDF4FF] hover:bg-[#D6E4FF] border border-[#D6E4FF] text-[#1D63ED] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => openSelectAudience(editingFormId)}
                    className="ph-btn-primary px-5 py-2 text-xs"
                  >
                    <Send className="w-4 h-4" /> Publish
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE: Form Settings Card matching Image 2 */}
            <div className="lg:col-span-4 ph-card p-5 space-y-5 h-fit">
              <div className="flex items-center gap-2 font-bold text-base text-[#0F172A]">
                <Settings className="w-4 h-4 text-[#1D63ED]" />
                Form Settings
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <Users className="w-4 h-4 text-[#1D63ED]" /> Target Audience
                </div>
                <p className="text-xs text-slate-500">Select who will receive and fill this form.</p>

                <div className="px-3.5 py-2.5 rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] text-xs font-semibold text-[#1D63ED] flex items-center gap-2">
                  {targetAudience === "companies" ? (
                    <Building2 className="w-4 h-4" />
                  ) : (
                    <GraduationCap className="w-4 h-4" />
                  )}
                  Selected Audience: {audienceLabel}
                </div>

                <button
                  type="button"
                  onClick={() => openSelectAudience(editingFormId)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D6E4FF] text-[#1D63ED] text-xs font-semibold flex items-center justify-between hover:bg-[#EDF4FF] transition"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {targetAudience === "students"
                      ? `Select Students (${selectedStudentIds.length})`
                      : targetAudience === "companies"
                      ? `Select Companies (${selectedCompanyIds.length})`
                      : `Select Students & Companies (${audienceCount})`}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs pt-4 border-t border-[#E2E8F0]">
                <div className="font-bold text-sm text-[#0F172A]">Form Options</div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                      <Calendar className="w-4 h-4 text-slate-500" /> Deadline (Optional)
                    </span>
                    <ToggleSwitch checked={hasDeadline} onChange={setHasDeadline} label="Deadline Optional" />
                  </div>
                  {hasDeadline && (
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="ph-input bg-white"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <ArrowLeftRight className="w-4 h-4 text-slate-500" /> One response per user
                  </span>
                  <ToggleSwitch checked={oneResponse} onChange={setOneResponse} label="One response per user" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <BarChart3 className="w-4 h-4 text-slate-500" /> Show response summary to audience
                  </span>
                  <ToggleSwitch
                    checked={showSummary}
                    onChange={setShowSummary}
                    label="Show response summary to audience"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <Mail className="w-4 h-4 text-slate-500" /> Send notification to selected audience
                  </span>
                  <ToggleSwitch
                    checked={sendNotif}
                    onChange={setSendNotif}
                    label="Send notification to selected audience"
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {step === "selectAudience" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="ph-breadcrumb">Feedback / {title} / Select Audience &amp; Publish</div>
              <h1 className="ph-page-title mt-1">{title}</h1>
              <p className="text-sm text-slate-500">
                Target Audience: <strong>{audienceLabel}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">1 Create Form ✓</span>
              <span className="px-3 py-1 rounded-full bg-[#1D63ED] text-white">2 Select Audience</span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600">3 Publish</span>
            </div>
          </div>

          <div className="ph-card p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={audienceSearch}
                onChange={(e) => setAudienceSearch(e.target.value)}
                placeholder="Search students or companies..."
                className="ph-input"
              />
              {(targetAudience === "students" || targetAudience === "both") && (
                <select
                  value={stuDeptFilter}
                  onChange={(e) => setStuDeptFilter(e.target.value)}
                  className="ph-input bg-white"
                >
                  <option value="All">All Departments</option>
                  <option value="CSE">CSE</option>
                  <option value="IT">IT</option>
                  <option value="ECE">ECE</option>
                  <option value="Finance">Finance</option>
                </select>
              )}
              <button
                onClick={() => {
                  if (targetAudience === "students" || targetAudience === "both") {
                    setSelectedStudentIds(filteredEligibleStudents.map((s) => s.id));
                  }
                  if (targetAudience === "companies" || targetAudience === "both") {
                    setSelectedCompanyIds(filteredEligibleCompanies.map((c) => c.id));
                  }
                }}
                className="px-3 py-2 rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] text-[#1D63ED] text-xs font-semibold"
              >
                Select All Filtered Audience
              </button>
            </div>

            {(targetAudience === "companies" || targetAudience === "both") && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#1D63ED]" /> Select Companies ({selectedCompanyIds.length})
                </h3>
                <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-slate-500 uppercase">
                        <th className="py-2.5 px-3">Pick</th>
                        <th className="py-2.5 px-3">Company Name</th>
                        <th className="py-2.5 px-3">Industry</th>
                        <th className="py-2.5 px-3">Representative</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEligibleCompanies.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={selectedCompanyIds.includes(c.id)}
                              onChange={() =>
                                setSelectedCompanyIds((prev) =>
                                  prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                                )
                              }
                            />
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{c.company_name}</td>
                          <td className="py-2.5 px-3">{c.industry}</td>
                          <td className="py-2.5 px-3">{c.rep_name || "HR Team"}</td>
                          <td className="py-2.5 px-3"><StatusBadge status={c.request_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {(targetAudience === "students" || targetAudience === "both") && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#1D63ED]" /> Select Students ({selectedStudentIds.length})
                </h3>
                <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-slate-500 uppercase">
                        <th className="py-2.5 px-3">Pick</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Roll No.</th>
                        <th className="py-2.5 px-3">Department</th>
                        <th className="py-2.5 px-3">Company</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEligibleStudents.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={selectedStudentIds.includes(s.id)}
                              onChange={() =>
                                setSelectedStudentIds((prev) =>
                                  prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                                )
                              }
                            />
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{s.full_name}</td>
                          <td className="py-2.5 px-3">{s.enrollment_no}</td>
                          <td className="py-2.5 px-3">{s.department_code}</td>
                          <td className="py-2.5 px-3">{s.company_name}</td>
                          <td className="py-2.5 px-3"><StatusBadge status={s.interview_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-3 border-t border-[#E2E8F0]">
              <button onClick={() => setStep("builder")} className="ph-btn-secondary px-4 py-2 text-xs">
                ← Back to Form
              </button>
              <div className="flex gap-2">
                <button onClick={() => saveOrPublishForm("Draft")} className="ph-btn-secondary px-4 py-2 text-xs">
                  Save as Draft
                </button>
                <button onClick={() => saveOrPublishForm("Published")} className="ph-btn-primary px-5 py-2 text-xs">
                  Publish Form ({audienceCount} recipients)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === "analytics" && analytics && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="ph-breadcrumb">
                Feedback &gt; {analytics.form.title} &gt; Responses &amp; Analytics
              </div>
              <h1 className="ph-page-title mt-1">Feedback Responses &amp; Analytics</h1>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep("list")} className="ph-btn-secondary px-3.5 py-2 text-xs">
                ← Back to Forms
              </button>
              <button
                onClick={() =>
                  exportRowsToCsv(
                    `${analytics.form.title.replace(/\s+/g, "_")}_Responses.csv`,
                    analytics.responses.map((r: any) => ({
                      Respondent: r.respondent_name,
                      Type: r.responder_type,
                      Group: r.respondent_group,
                      Experience: r.overall_experience,
                      Rating: r.difficulty_rating,
                      SubmittedAt: r.submitted_at,
                    }))
                  )
                }
                className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Export Excel/CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiCard icon={<Users className="w-5 h-5" />} value={analytics.stats.assigned} label="Assigned" tone="blue" />
            <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={analytics.stats.submitted} label="Submitted" tone="green" />
            <KpiCard icon={<FileText className="w-5 h-5" />} value={analytics.stats.pending} label="Pending" tone="amber" />
            <KpiCard icon={<BarChart3 className="w-5 h-5" />} value={`${analytics.stats.responseRate}%`} label="Response Rate" tone="indigo" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="ph-card p-5">
              <div className="font-bold text-xs text-[#0F172A] mb-3">Q1. Overall Experience</div>
              <SvgDonutChart
                centerValue={analytics.stats.submitted}
                centerLabel="Responses"
                segments={[
                  { label: "Excellent", value: analytics.experienceBreakdown.Excellent || 0, color: "#1D4ED8" },
                  { label: "Good", value: analytics.experienceBreakdown.Good || 0, color: "#3B82F6" },
                  { label: "Average", value: analytics.experienceBreakdown.Average || 0, color: "#93C5FD" },
                  { label: "Poor", value: analytics.experienceBreakdown.Poor || 0, color: "#E2E8F0" },
                ]}
              />
            </div>

            <div className="ph-card p-5 space-y-2.5">
              <div className="font-bold text-xs text-[#0F172A] mb-2">Q2. Selected Areas</div>
              {Object.entries(analytics.areaBreakdown || {}).map(([area, count]: [string, any]) => {
                const pct = analytics.stats.submitted > 0 ? Math.round((count / analytics.stats.submitted) * 100) : 0;
                return (
                  <div key={area} className="text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-700">{area}</span>
                      <span className="font-semibold text-[#0F172A]">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-[#1D63ED]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ph-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="font-bold text-xs text-[#0F172A]">Q3. Rating Breakdown</div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                  ★ {analytics.stats.avgRating} / 5
                </span>
              </div>
              <SvgLineChart
                points={[1, 2, 3, 4, 5].map((r) => ({
                  label: String(r),
                  value:
                    analytics.stats.submitted > 0
                      ? Math.round(((analytics.ratingBreakdown[r] || 0) / analytics.stats.submitted) * 100)
                      : 0,
                }))}
              />
            </div>
          </div>

          <div className="ph-card p-5">
            <div className="font-bold text-sm text-[#0F172A] mb-3">
              Individual Responses ({analytics.responses.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] text-slate-500 uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Respondent</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Department / City</th>
                  <th className="py-2.5 px-3">Overall Experience</th>
                  <th className="py-2.5 px-3">Rating</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.responses.map((r: any, idx: number) => (
                  <tr key={r.id}>
                    <td className="py-3 px-3">{idx + 1}</td>
                    <td className="py-3 px-3 font-semibold text-[#0F172A]">{r.respondent_name}</td>
                    <td className="py-3 px-3 capitalize">
                      <span className="px-2 py-0.5 rounded bg-[#E8F1FF] text-[#1D63ED] font-semibold">{r.responder_type}</span>
                    </td>
                    <td className="py-3 px-3">{r.respondent_group || "–"}</td>
                    <td className="py-3 px-3"><StatusBadge status={r.overall_experience} /></td>
                    <td className="py-3 px-3 font-semibold">{r.difficulty_rating} ★</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedResponse(r)}
                        className="px-3 py-1 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-[#1D63ED] font-semibold"
                      >
                        View Response
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false);
          setPreviewFormSnapshot(null);
        }}
        title={`Live Preview: ${activePreview.title}`}
        subtitle={`Target Audience: ${activePreview.audience} — ${activePreview.description}`}
      >
        <div className="space-y-4 text-xs">
          {activePreview.questions.map((q, idx) => (
            <div key={q.id} className="p-3.5 rounded-xl border border-[#E2E8F0] space-y-2">
              <div className="font-semibold text-[#0F172A]">
                {idx + 1}. {q.text}
              </div>
              {q.type === "multiple_choice" && (
                <div className="flex flex-wrap gap-3">
                  {(q.options || []).map((o: string) => (
                    <label key={o} className="flex items-center gap-1.5">
                      <input type="radio" disabled /> {o}
                    </label>
                  ))}
                </div>
              )}
              {q.type === "checkboxes" && (
                <div className="flex flex-wrap gap-3">
                  {(q.options || []).map((o: string) => (
                    <label key={o} className="flex items-center gap-1.5">
                      <input type="checkbox" disabled /> {o}
                    </label>
                  ))}
                </div>
              )}
              {q.type === "rating" && <div className="text-amber-500 text-base">★★★★★</div>}
              {q.type === "long_answer" && (
                <textarea disabled rows={2} placeholder="Detailed response..." className="w-full p-2 border rounded-lg bg-slate-50" />
              )}
            </div>
          ))}
        </div>
      </Modal>

      {/* Response Detail Modal */}
      <Modal
        open={Boolean(selectedResponse)}
        onClose={() => setSelectedResponse(null)}
        title={selectedResponse ? `${selectedResponse.respondent_name} (${selectedResponse.responder_type})` : ""}
      >
        {selectedResponse && (
          <div className="space-y-2 text-xs text-slate-700">
            <div><strong>Overall Experience:</strong> {selectedResponse.overall_experience}</div>
            <div><strong>Areas Covered:</strong> {(selectedResponse.answers?.q2 || []).join(", ")}</div>
            <div><strong>Rating:</strong> {selectedResponse.difficulty_rating} / 5</div>
            <div><strong>Detailed Feedback:</strong> {selectedResponse.answers?.q4 || "–"}</div>
          </div>
        )}
      </Modal>

      {/* Direct Feedback Modal */}
      <Modal
        open={directModalOpen}
        onClose={() => setDirectModalOpen(false)}
        title="Give Direct Feedback (to Student or Company)"
        subtitle="Share direct placement or performance feedback."
      >
        <form onSubmit={submitDirectFeedback} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Recipient Type</label>
            <select
              value={directForm.targetScope}
              onChange={(e) => setDirectForm({ ...directForm, targetScope: e.target.value })}
              className="ph-input bg-white"
            >
              <option value="student">Student</option>
              <option value="company">Company</option>
            </select>
          </div>
          {directForm.targetScope === "student" ? (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Student</label>
              <select
                required
                value={directForm.targetStudentId}
                onChange={(e) => setDirectForm({ ...directForm, targetStudentId: e.target.value })}
                className="ph-input bg-white"
              >
                <option value="">Choose student...</option>
                {eligibleStudents.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.enrollment_no})</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Company</label>
              <select
                required
                value={directForm.targetCompanyId}
                onChange={(e) => setDirectForm({ ...directForm, targetCompanyId: e.target.value })}
                className="ph-input bg-white"
              >
                <option value="">Choose company...</option>
                {eligibleCompanies.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Overall Experience</label>
              <select
                value={directForm.overallExperience}
                onChange={(e) => setDirectForm({ ...directForm, overallExperience: e.target.value })}
                className="ph-input bg-white"
              >
                <option>Excellent</option>
                <option>Good</option>
                <option>Average</option>
                <option>Poor</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rating (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={directForm.rating}
                onChange={(e) => setDirectForm({ ...directForm, rating: Number(e.target.value) })}
                className="ph-input bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Feedback Comments *</label>
            <textarea
              required
              rows={3}
              value={directForm.comments}
              onChange={(e) => setDirectForm({ ...directForm, comments: e.target.value })}
              placeholder="Write detailed feedback..."
              className="ph-input bg-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDirectModalOpen(false)} className="ph-btn-secondary px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="ph-btn-primary px-4 py-2 text-xs">
              Send Feedback
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
