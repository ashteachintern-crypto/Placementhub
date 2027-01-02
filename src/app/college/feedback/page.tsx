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
  Layers,
  Hourglass,
  PieChart,
  MoreVertical,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KpiCard,
  Modal,
  PaginationBar,
  StatusBadge,
  SvgDonutChart,
  exportRowsToCsv,
  useConfirm,
  useToast,
} from "@/components/ui";
import {
  FeedbackFormFields,
  FeedbackResponseDetailContent,
} from "@/components/feedback/FeedbackFormFields";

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
        checked ? "bg-[#0756D9]" : "bg-slate-300"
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
  const confirm = useConfirm();
  const [step, setStep] = useState<BuilderStep>("list");
  const [listTab, setListTab] = useState<"forms" | "status" | "direct">("forms");
  const [forms, setForms] = useState<any[]>([]);
  const [directFeedbacks, setDirectFeedbacks] = useState<any[]>([]);
  const [submissionStatuses, setSubmissionStatuses] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});

  // List filters
  const [search, setSearch] = useState("");
  const [timeFilter, setTimeFilter] = useState("All Time");
  const [audienceFilter, setAudienceFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Submission Status Dashboard tab filters
  const [statusSearch, setStatusSearch] = useState("");
  const [statusFormFilter, setStatusFormFilter] = useState("all");
  const [statusRecipientType, setStatusRecipientType] = useState<"all" | "student" | "company">("all");
  const [statusSubmissionState, setStatusSubmissionState] = useState<"all" | "Submitted" | "Pending">("all");
  const [statusPage, setStatusPage] = useState(1);

  // Form Builder State (matching Image 2)
  const [editingFormId, setEditingFormId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState<AudienceChoice>("students");
  const [formType, setFormType] = useState("Interview Feedback");
  const [targetCompanyName, setTargetCompanyName] = useState("");
  const [questions, setQuestions] = useState<any[]>([]);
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

  // Step 3: Analytics & Submission Status State
  const [analytics, setAnalytics] = useState<any>(null);
  const [analyticsDept, setAnalyticsDept] = useState("All Departments");
  const [analyticsBatch, setAnalyticsBatch] = useState("All Batches");
  const [analyticsSearch, setAnalyticsSearch] = useState("");
  const [analyticsStatusFilter, setAnalyticsStatusFilter] = useState("All Status");
  const [analyticsRecipientType, setAnalyticsRecipientType] = useState<"all" | "student" | "company">("all");
  const [analyticsSubmissionState, setAnalyticsSubmissionState] = useState<"all" | "Submitted" | "Pending">("all");
  const [analyticsMenuOpen, setAnalyticsMenuOpen] = useState(false);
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
      const res = await apiFetch<{
        forms: any[];
        directFeedbacks: any[];
        submissionStatuses: any[];
        kpis: any;
      }>("/feedback/forms");
      setForms(res.forms || []);
      setDirectFeedbacks(res.directFeedbacks || []);
      setSubmissionStatuses(res.submissionStatuses || []);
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
    setTitle("");
    setDescription("");
    setFormType("Interview Feedback");
    setTargetCompanyName("");
    setTargetAudience("students");
    setStuDeptFilter("All");
    setAudienceSearch("");
    setHasDeadline(false);
    setDeadline("");
    setOneResponse(true);
    setShowSummary(false);
    setSendNotif(true);
    setSelectedStudentIds([]);
    setSelectedCompanyIds([]);
    setEditingOptionQuestionId(null);
    setQuestions([]);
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
    const ok = await confirm({
      title: nextStatus === "Closed" ? "Close Feedback Form?" : "Reopen Feedback Form?",
      message:
        nextStatus === "Closed"
          ? `Are you sure you want to close "${f.title}" so no new responses are accepted?`
          : `Are you sure you want to reopen "${f.title}" for responses?`,
      confirmText: nextStatus === "Closed" ? "Yes, Close" : "Yes, Reopen",
      tone: nextStatus === "Closed" ? "warning" : "primary",
    });
    if (!ok) return;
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
    if (!title.trim()) {
      toast("Please enter a feedback form title first.", "error");
      return;
    }
    if (questions.length === 0) {
      toast("Please add at least one question before selecting audience & publishing.", "error");
      return;
    }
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
    if (!title.trim()) {
      toast("Form title is required.", "error");
      return;
    }
    let sIds = selectedStudentIds;
    let cIds = selectedCompanyIds;
    if (status === "Published") {
      if (questions.length === 0) {
        toast("Please add at least one question before publishing.", "error");
        return;
      }
      if (step === "builder" && sIds.length === 0 && cIds.length === 0) {
        const res = await loadAudienceOptions(editingFormId || 0);
        if (targetAudience === "students" || targetAudience === "both") sIds = (res.students || []).map((s) => s.id);
        if (targetAudience === "companies" || targetAudience === "both") cIds = (res.companies || []).map((c) => c.id);
      }
      const totalSelected =
        (targetAudience === "students" || targetAudience === "both" ? sIds.length : 0) +
        (targetAudience === "companies" || targetAudience === "both" ? cIds.length : 0);
      if (totalSelected === 0) {
        toast("Please select at least one student or company to receive this form.", "error");
        return;
      }
      const ok = await confirm({
        title: "Publish Feedback Form?",
        message: `Are you sure you want to publish "${title.trim()}" to ${totalSelected} selected ${targetAudience === "both" ? "recipients (students & companies)" : targetAudience}?`,
        confirmText: "Yes, Publish",
        tone: "primary",
      });
      if (!ok) return;
    }
    try {
      const payload = {
        title: title.trim(),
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

  const openAnalytics = async (
    formId: number,
    deptOverride?: string,
    batchOverride?: string,
    resetFilters = true
  ) => {
    setOpenMenuId(null);
    setAnalyticsMenuOpen(false);
    const deptVal = resetFilters ? "All Departments" : deptOverride ?? analyticsDept;
    const batchVal = resetFilters ? "All Batches" : batchOverride ?? analyticsBatch;
    if (resetFilters) {
      setAnalyticsDept("All Departments");
      setAnalyticsBatch("All Batches");
      setAnalyticsSearch("");
      setAnalyticsStatusFilter("All Status");
      setAnalyticsRecipientType("all");
      setAnalyticsSubmissionState("all");
    }
    try {
      const qs = new URLSearchParams({
        department: deptVal,
        batch: batchVal,
      });
      const res = await apiFetch(`/feedback/forms/${formId}/analytics?${qs.toString()}`);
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

  const filteredSubmissionStatuses = useMemo(() => {
    return submissionStatuses.filter((row) => {
      if (statusFormFilter !== "all" && String(row.form_id) !== String(statusFormFilter)) return false;
      if (statusRecipientType !== "all" && row.recipient_type !== statusRecipientType) return false;
      if (statusSubmissionState !== "all" && row.submission_status !== statusSubmissionState) return false;
      if (
        statusSearch &&
        !`${row.recipient_name || ""} ${row.recipient_meta || ""} ${row.recipient_group || ""} ${row.recipient_email || ""} ${row.form_title || ""}`
          .toLowerCase()
          .includes(statusSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [submissionStatuses, statusFormFilter, statusRecipientType, statusSubmissionState, statusSearch]);

  const statusFormScopedRows = useMemo(() => {
    return statusFormFilter === "all"
      ? submissionStatuses
      : submissionStatuses.filter((row) => String(row.form_id) === String(statusFormFilter));
  }, [submissionStatuses, statusFormFilter]);

  const statusSummaryCounts = useMemo(() => {
    const stu = statusFormScopedRows.filter((r) => r.recipient_type === "student");
    const comp = statusFormScopedRows.filter((r) => r.recipient_type === "company");
    return {
      studentTotal: stu.length,
      studentSubmitted: stu.filter((r) => r.submission_status === "Submitted").length,
      studentPending: stu.filter((r) => r.submission_status === "Pending").length,
      companyTotal: comp.length,
      companySubmitted: comp.filter((r) => r.submission_status === "Submitted").length,
      companyPending: comp.filter((r) => r.submission_status === "Pending").length,
    };
  }, [statusFormScopedRows]);

  const statusPageSize = 10;
  const paginatedSubmissionStatuses = filteredSubmissionStatuses.slice(
    (statusPage - 1) * statusPageSize,
    statusPage * statusPageSize
  );

  const selectedModalQuestions = useMemo(() => {
    if (!selectedResponse) return [];
    const matchedForm = forms.find((f) => f.id === selectedResponse.form_id);
    if (matchedForm && Array.isArray(matchedForm.questions)) return matchedForm.questions;
    if (Array.isArray(analytics?.form?.questions)) return analytics.form.questions;
    return [];
  }, [selectedResponse, forms, analytics]);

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
                <span className="p-2 rounded-xl bg-[#EDF4FD] text-[#0756D9]">
                  <ClipboardCheck className="w-5 h-5" />
                </span>
                <h1 className="ph-page-title">Feedback Forms</h1>
              </div>
              <p className="text-sm text-[#64748B] mt-1">
                Create feedback forms, assign them to selected students or companies, and view responses with analytics.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={openDirectFeedbackModal}
                className="ph-btn-secondary px-3.5 py-2.5 text-xs"
              >
                <MessageSquarePlus className="w-4 h-4 text-[#0756D9]" /> Give Direct Feedback
              </button>
              <button
                onClick={startNewForm}
                className="ph-btn-primary px-4 py-2.5 text-xs"
              >
                <Plus className="w-4 h-4" /> Create New Form
              </button>
            </div>
          </div>

          {/* 5 KPI Cards including Submitted vs Pending with Student/Company split */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <KpiCard
              icon={<FileText className="w-5 h-5" />}
              value={kpis.totalForms ?? 0}
              label="Total Forms"
              sublabel={`${kpis.publishedForms ?? 0} Published`}
              tone="blue"
            />
            <KpiCard
              icon={<Users className="w-5 h-5" />}
              value={kpis.totalAssigned ?? 0}
              label="Total Assigned"
              sublabel={`${kpis.totalStudentsAssigned ?? 0} Students • ${kpis.totalCompaniesAssigned ?? 0} Companies`}
              tone="purple"
            />
            <KpiCard
              icon={<CheckCircle2 className="w-5 h-5" />}
              value={kpis.totalSubmitted ?? 0}
              label="Submitted"
              sublabel={`${kpis.totalStudentsSubmitted ?? 0} Students • ${kpis.totalCompaniesSubmitted ?? 0} Companies`}
              tone="green"
            />
            <KpiCard
              icon={<Hourglass className="w-5 h-5" />}
              value={kpis.totalPending ?? 0}
              label="Pending"
              sublabel={`${kpis.totalStudentsPending ?? 0} Students • ${kpis.totalCompaniesPending ?? 0} Companies`}
              tone="amber"
            />
            <KpiCard
              icon={<BarChart3 className="w-5 h-5" />}
              value={`${kpis.overallResponseRate ?? 0}%`}
              label="Response Rate"
              sublabel="Across all assigned forms"
              tone="indigo"
            />
          </div>

          {/* Sub-switch for Forms, Submission Status Tracker, and Direct Feedback */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setListTab("forms")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                listTab === "forms"
                  ? "bg-[#0756D9] text-white border-[#0756D9]"
                  : "bg-white text-slate-700 border-[#D8E3F0] hover:bg-slate-50"
              }`}
            >
              Feedback Forms ({forms.length})
            </button>
            <button
              onClick={() => setListTab("status")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                listTab === "status"
                  ? "bg-[#0756D9] text-white border-[#0756D9]"
                  : "bg-white text-slate-700 border-[#D8E3F0] hover:bg-slate-50"
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Submission Status ({kpis.totalSubmitted ?? 0} Submitted • {kpis.totalPending ?? 0} Pending)
            </button>
            <button
              onClick={() => setListTab("direct")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                listTab === "direct"
                  ? "bg-[#0756D9] text-white border-[#0756D9]"
                  : "bg-white text-slate-700 border-[#D8E3F0] hover:bg-slate-50"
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
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
                  />
                </div>
                <select
                  value={timeFilter}
                  onChange={(e) => {
                    setTimeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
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
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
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
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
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
                  className="sm:col-span-1 px-3 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              {/* Form List Rows matching Image 1 */}
              <div className="space-y-3">
                {paginatedForms.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-[#D8E3F0] rounded-xl">
                    No matching feedback forms found.
                  </div>
                ) : (
                  paginatedForms.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => openAnalytics(f.id)}
                      className="p-4 rounded-xl border border-[#D8E3F0] hover:border-[#0756D9] hover:shadow-sm bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative cursor-pointer transition"
                    >
                      <div className="flex items-start gap-3.5 max-w-md">
                        <div className="w-11 h-11 rounded-xl bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0">
                          {f.target_audience === "companies" ? (
                            <Building2 className="w-5 h-5" />
                          ) : (
                            <ClipboardCheck className="w-5 h-5" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#14233B]">{f.title}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCEBFC] text-[#0756D9] capitalize">
                              {f.target_audience || "students"}
                            </span>
                          </div>
                          <div className="text-xs text-[#64748B] line-clamp-1">{f.description}</div>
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

                      <div className="flex flex-wrap items-center gap-5 text-xs">
                        <div>
                          <div className="text-slate-400 text-[11px]">Assigned</div>
                          <div className="font-bold text-[#14233B] inline-flex items-center gap-1 mt-0.5">
                            <Users className="w-3.5 h-3.5 text-[#0756D9]" /> {f.assigned_count}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Submitted</div>
                          <div className="font-bold text-emerald-700 inline-flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {f.submitted_count}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[11px]">Pending</div>
                          <div className="font-bold text-amber-600 inline-flex items-center gap-1 mt-0.5">
                            <Hourglass className="w-3.5 h-3.5 text-amber-500" /> {f.pending_count ?? Math.max(0, (f.assigned_count || 0) - (f.submitted_count || 0))}
                          </div>
                        </div>
                        <div className="w-28">
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-400">Response Rate</span>
                            <span className="font-bold text-[#14233B]">{f.responseRate}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${f.responseRate >= 70 ? "bg-emerald-500" : "bg-[#0756D9]"}`}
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
                      <div className="relative flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openAnalytics(f.id)}
                          className="px-3 py-2 rounded-xl bg-[#EDF4FD] hover:bg-[#DCEBFC] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <BarChart3 className="w-3.5 h-3.5" /> Status
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId((prev) => (prev === f.id ? null : f.id))}
                          className="px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-[#EDF4FD] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          Actions <ChevronDown className="w-3.5 h-3.5" />
                        </button>

                        {openMenuId === f.id && (
                          <div className="absolute right-0 top-10 w-52 bg-white rounded-xl border border-[#D8E3F0] shadow-xl py-1.5 z-30 text-xs">
                            <button
                              type="button"
                              onClick={() => openEditForm(f)}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#0756D9] flex items-center gap-2 font-medium"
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
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#0756D9] flex items-center gap-2 font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview Form
                            </button>
                            <button
                              type="button"
                              onClick={() => openAnalytics(f.id)}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#0756D9] flex items-center gap-2 font-medium"
                            >
                              <BarChart3 className="w-3.5 h-3.5" /> Submission Status &amp; Analytics
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null);
                                await apiFetch(`/feedback/forms/${f.id}/duplicate`, { method: "POST" });
                                toast("Form duplicated!");
                                loadForms();
                              }}
                              className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#0756D9] flex items-center gap-2 font-medium"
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
          ) : listTab === "status" ? (
            <div className="ph-card p-5 space-y-4">
              {/* Student & Company Submission Status Summary Strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#D8E3F0] bg-[#F8FBFF] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#14233B]">
                    <span className="p-1.5 rounded-lg bg-[#DCEBFC] text-[#0756D9]">
                      <GraduationCap className="w-4 h-4" />
                    </span>
                    Students Feedback Status ({statusSummaryCounts.studentTotal})
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200">
                      {statusSummaryCounts.studentSubmitted} Submitted
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 text-[#D97706] border border-amber-200">
                      {statusSummaryCounts.studentPending} Pending
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-[#D8E3F0] bg-[#F8FBFF] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#14233B]">
                    <span className="p-1.5 rounded-lg bg-violet-50 text-[#7C3AED]">
                      <Building2 className="w-4 h-4" />
                    </span>
                    Companies Feedback Status ({statusSummaryCounts.companyTotal})
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200">
                      {statusSummaryCounts.companySubmitted} Submitted
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 text-[#D97706] border border-amber-200">
                      {statusSummaryCounts.companyPending} Pending
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-6 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={statusSearch}
                      onChange={(e) => {
                        setStatusSearch(e.target.value);
                        setStatusPage(1);
                      }}
                      placeholder="Search student/company name, roll no., email, form..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
                    />
                  </div>
                  <select
                    value={statusFormFilter}
                    onChange={(e) => {
                      setStatusFormFilter(e.target.value);
                      setStatusPage(1);
                    }}
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white"
                  >
                    <option value="all">All Feedback Forms</option>
                    {forms.map((f) => (
                      <option key={f.id} value={String(f.id)}>
                        {f.title} ({f.status})
                      </option>
                    ))}
                  </select>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusSearch("");
                        setStatusFormFilter("all");
                        setStatusRecipientType("all");
                        setStatusSubmissionState("all");
                        setStatusPage(1);
                      }}
                      className="px-2.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportRowsToCsv(
                          "Feedback_Submission_Status.csv",
                          filteredSubmissionStatuses.map((r) => ({
                            Recipient: r.recipient_name,
                            Type: r.recipient_type === "company" ? "Company" : "Student",
                            RollNoOrRep: r.recipient_meta || "-",
                            DepartmentOrIndustry: r.recipient_group || "-",
                            Email: r.recipient_email || "-",
                            Form: r.form_title,
                            Status: r.submission_status,
                            SubmittedOn: r.submitted_at || "-",
                          }))
                        );
                        toast("Submission status exported to CSV!");
                      }}
                      className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: "all", label: "All Recipients" },
                        { key: "student", label: "Students" },
                        { key: "company", label: "Companies" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setStatusRecipientType(opt.key);
                          setStatusPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                          statusRecipientType === opt.key
                            ? "bg-[#0756D9] text-white border-[#0756D9]"
                            : "bg-white text-slate-600 border-[#D8E3F0] hover:bg-slate-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: "all", label: "All Status" },
                        { key: "Submitted", label: "Submitted" },
                        { key: "Pending", label: "Pending" },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => {
                          setStatusSubmissionState(st.key);
                          setStatusPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                          statusSubmissionState === st.key
                            ? st.key === "Submitted"
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : st.key === "Pending"
                              ? "bg-amber-500 text-white border-amber-500"
                              : "bg-[#14233B] text-white border-[#14233B]"
                            : "bg-white text-slate-600 border-[#D8E3F0] hover:bg-slate-50"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submission Status Table */}
              <div className="overflow-x-auto border border-[#D8E3F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D8E3F0] bg-[#EBF1FD] text-[11px] font-semibold text-[#14233B]">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Recipient</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Details / Dept / Industry</th>
                      <th className="py-2.5 px-3">Feedback Form</th>
                      <th className="py-2.5 px-3">Submission Status</th>
                      <th className="py-2.5 px-3">Submitted On</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {paginatedSubmissionStatuses.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          No recipient submission records matched your current filters.
                        </td>
                      </tr>
                    ) : (
                      paginatedSubmissionStatuses.map((r, idx) => (
                        <tr key={`${r.form_id}-${r.recipient_type}-${r.student_id || r.company_id || idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 text-[#64748B]">{(statusPage - 1) * statusPageSize + idx + 1}</td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#14233B]">{r.recipient_name}</div>
                            {r.recipient_email && <div className="text-[11px] text-[#64748B]">{r.recipient_email}</div>}
                          </td>
                          <td className="py-3 px-3">
                            {r.recipient_type === "company" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-50 text-[#7C3AED] border border-violet-200">
                                <Building2 className="w-3 h-3" /> Company
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCEBFC] text-[#0756D9] border border-[#BFD7F8]">
                                <GraduationCap className="w-3 h-3" /> Student
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            <div>{r.recipient_meta || "–"}</div>
                            {r.recipient_group && <div className="text-[11px] text-[#64748B]">{r.recipient_group}</div>}
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => openAnalytics(r.form_id)}
                              className="font-semibold text-[#0756D9] hover:underline text-left"
                            >
                              {r.form_title}
                            </button>
                            <div className="text-[10px] text-[#64748B]">{r.form_status}</div>
                          </td>
                          <td className="py-3 px-3">
                            <StatusBadge status={r.submission_status} />
                          </td>
                          <td className="py-3 px-3 text-[#64748B]">
                            {r.submitted_at
                              ? new Date(r.submitted_at).toLocaleString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: true,
                                })
                              : "Not submitted yet"}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {r.submission_status === "Submitted" ? (
                              <button
                                type="button"
                                onClick={() => setSelectedResponse(r)}
                                className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] hover:bg-[#EDF4FD] text-[#0756D9] font-semibold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View Response
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-amber-600">Awaiting response</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                total={filteredSubmissionStatuses.length}
                page={statusPage}
                pageSize={statusPageSize}
                onPageChange={setStatusPage}
                label="recipients"
              />
            </div>
          ) : (
            <div className="ph-card p-5 space-y-3">
              {directFeedbacks.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No direct feedback entries yet.</p>
              ) : (
                directFeedbacks.map((df) => (
                  <div key={df.id} className="p-4 rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-[#14233B]">
                        {df.sender_role === "company"
                          ? `From Company: ${df.sender_company_name}`
                          : `From College → ${df.target_student_name || df.target_company_name || "Audience"}`}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#DCEBFC] text-[#0756D9] font-semibold capitalize">
                          Target: {df.target_scope}
                          {df.target_student_name ? ` (${df.target_student_name})` : ""}
                        </span>
                        <StatusBadge status={df.overall_experience} />
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                          ★ {df.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-700 bg-white p-3 rounded-lg border border-[#D8E3F0]">{df.comments}</p>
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
                <Star className="w-6 h-6 text-[#0756D9]" />
                <h1 className="ph-page-title">Feedback Form Builder</h1>
              </div>
              <p className="text-sm text-[#64748B] mt-1">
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
                className="px-4 py-2 rounded-xl border border-[#D8E3F0] text-[#0756D9] bg-white hover:bg-[#EDF4FD] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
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
                <div className="w-11 h-11 rounded-xl bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Feedback form title"
                    className="w-full text-base sm:text-lg font-bold text-[#14233B] px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] focus:bg-white"
                  />
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Form description..."
                    className="w-full text-xs text-slate-600 px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] focus:bg-white"
                  />
                </div>
              </div>

              {/* Who will fill this feedback form? * */}
              <div className="px-4 py-3 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#14233B]">
                  <Users className="w-4 h-4 text-[#0756D9]" />
                  Who will fill this feedback form? <span className="text-rose-500">*</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "students", label: "Students", icon: <GraduationCap className="w-4 h-4 text-[#0756D9]" /> },
                      { key: "companies", label: "Companies", icon: <Building2 className="w-4 h-4 text-[#0756D9]" /> },
                      { key: "both", label: "Both", icon: <Users className="w-4 h-4 text-[#0756D9]" /> },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTargetAudience(opt.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition ${
                        targetAudience === opt.key
                          ? "bg-white border-[#0756D9] text-[#0756D9] shadow-sm ring-1 ring-[#0756D9]"
                          : "bg-white/80 border-[#D8E3F0] text-slate-600 hover:bg-white"
                      }`}
                    >
                      {opt.icon}
                      {opt.label}
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          targetAudience === opt.key ? "border-[#0756D9]" : "border-slate-300"
                        }`}
                      >
                        {targetAudience === opt.key && <span className="w-2 h-2 rounded-full bg-[#0756D9]" />}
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
                      className="rounded-xl border border-[#D8E3F0] bg-white p-4 space-y-2.5 hover:border-[#BFD7F8] transition"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-300 shrink-0" />
                          <span className="w-6 h-6 rounded-md bg-[#0756D9] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            value={q.text}
                            onChange={(e) =>
                              setQuestions(
                                questions.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                              )
                            }
                            className="flex-1 min-w-0 text-xs sm:text-sm font-semibold text-[#14233B] px-2.5 py-1.5 rounded-lg border border-transparent hover:border-[#D8E3F0] focus:border-[#0756D9]"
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
                            className="px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] text-xs bg-white font-medium text-slate-700"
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
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0756D9] hover:bg-[#EDF4FD]"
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
                                  ? "bg-[#EDF4FD] text-[#0756D9]"
                                  : "text-slate-400 hover:text-[#0756D9] hover:bg-[#EDF4FD]"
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
                                  className="px-2.5 py-1 rounded-lg border border-[#D8E3F0] text-xs w-32 bg-white"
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
                                className="px-2.5 py-1 rounded-lg border border-dashed border-[#0756D9]/40 text-[#0756D9] text-xs font-semibold"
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
                        <div className="pl-12 flex items-center gap-2 text-xs text-[#64748B]">
                          <span className="text-base tracking-wider">
                            <span className="text-amber-400">★★★★</span>
                            <span className="text-slate-300">★</span>
                          </span>
                          <span>(1 = Very Easy, 5 = Very Difficult)</span>
                        </div>
                      )}

                      {q.type === "long_answer" && (
                        <div className="pl-12">
                          <div className="px-3.5 py-2.5 rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] text-xs text-slate-400">
                            Enter a detailed response...
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Bar inside Left Sheet matching Image 2 */}
              <div className="pt-3 border-t border-[#D8E3F0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-[#EDF4FD] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add Question
                  </button>
                  <span className="text-xs text-[#64748B] font-medium">Question Type:</span>
                  <select
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#D8E3F0] text-xs bg-white font-medium text-slate-700"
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
                    className="px-4 py-2 rounded-xl bg-[#EDF4FD] hover:bg-[#D8E3F0] border border-[#D8E3F0] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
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
              <div className="flex items-center gap-2 font-bold text-base text-[#14233B]">
                <Settings className="w-4 h-4 text-[#0756D9]" />
                Form Settings
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#14233B]">
                  <Users className="w-4 h-4 text-[#0756D9]" /> Target Audience
                </div>
                <p className="text-xs text-[#64748B]">Select who will receive and fill this form.</p>

                <div className="px-3.5 py-2.5 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] text-xs font-semibold text-[#0756D9] flex items-center gap-2">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8E3F0] text-[#0756D9] text-xs font-semibold flex items-center justify-between hover:bg-[#EDF4FD] transition"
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

              <div className="space-y-3.5 text-xs pt-4 border-t border-[#D8E3F0]">
                <div className="font-bold text-sm text-[#14233B]">Form Options</div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                      <Calendar className="w-4 h-4 text-[#64748B]" /> Deadline (Optional)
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
                    <ArrowLeftRight className="w-4 h-4 text-[#64748B]" /> One response per user
                  </span>
                  <ToggleSwitch checked={oneResponse} onChange={setOneResponse} label="One response per user" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <BarChart3 className="w-4 h-4 text-[#64748B]" /> Show response summary to audience
                  </span>
                  <ToggleSwitch
                    checked={showSummary}
                    onChange={setShowSummary}
                    label="Show response summary to audience"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <Mail className="w-4 h-4 text-[#64748B]" /> Send notification to selected audience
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
              <p className="text-sm text-[#64748B]">
                Target Audience: <strong>{audienceLabel}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">1 Create Form ✓</span>
              <span className="px-3 py-1 rounded-full bg-[#0756D9] text-white">2 Select Audience</span>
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
                  {Array.from(
                    new Set(
                      eligibleStudents.map((s) => s.department_code).filter(Boolean)
                    )
                  ).map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (targetAudience === "students" || targetAudience === "both") {
                      setSelectedStudentIds(filteredEligibleStudents.map((s) => s.id));
                    }
                    if (targetAudience === "companies" || targetAudience === "both") {
                      setSelectedCompanyIds(filteredEligibleCompanies.map((c) => c.id));
                    }
                  }}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] text-[#0756D9] text-xs font-semibold"
                >
                  Select All Filtered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (targetAudience === "students" || targetAudience === "both") {
                      setSelectedStudentIds([]);
                    }
                    if (targetAudience === "companies" || targetAudience === "both") {
                      setSelectedCompanyIds([]);
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-white border border-[#D8E3F0] text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Clear
                </button>
              </div>
            </div>

            {(targetAudience === "companies" || targetAudience === "both") && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#14233B] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0756D9]" /> Select Companies ({selectedCompanyIds.length})
                </h3>
                <div className="overflow-x-auto border border-[#D8E3F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#D8E3F0] bg-[#F8FAFC] text-[11px] text-[#64748B] uppercase">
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
                          <td className="py-2.5 px-3 font-semibold text-[#14233B]">{c.company_name}</td>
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
                <h3 className="text-sm font-bold text-[#14233B] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#0756D9]" /> Select Students ({selectedStudentIds.length})
                </h3>
                <div className="overflow-x-auto border border-[#D8E3F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#D8E3F0] bg-[#F8FAFC] text-[11px] text-[#64748B] uppercase">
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
                          <td className="py-2.5 px-3 font-semibold text-[#14233B]">{s.full_name}</td>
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

            <div className="flex justify-between pt-3 border-t border-[#D8E3F0]">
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

      {step === "analytics" && analytics && (() => {
        const aForm = analytics.form || {};
        const aQs: any[] = Array.isArray(aForm.questions) ? aForm.questions : [];
        const aq = analytics.analyticsQuestions || {};
        const q1Title = aq.q1Text || aQs[0]?.text || "Overall Feedback Breakdown";
        const q2Title = aq.q2Text || aQs[1]?.text || "Selected Categories / Areas";
        const q3Title = aq.q3Text || aQs[2]?.text || "Rating Distribution";
        const expEntries = Object.entries(analytics.experienceBreakdown || {}) as [string, number][];
        const donutColors = ["#1E40AF", "#2563EB", "#60A5FA", "#DBEAFE"];
        const areaEntries = Object.entries(analytics.areaBreakdown || {}) as [string, number][];
        const submittedTotal = analytics.stats?.submitted || 0;
        const assignedTotal = analytics.stats?.assigned || 0;
        const respRate = analytics.stats?.responseRate || 0;
        const sStats = analytics.studentStats || { assigned: 0, submitted: 0, pending: 0 };
        const cStats = analytics.companyStats || { assigned: 0, submitted: 0, pending: 0 };

        const allRecipients: any[] = analytics.recipients || analytics.responses || [];
        const recipientsByType = allRecipients.filter((r: any) =>
          analyticsRecipientType === "all" ? true : r.recipient_type === analyticsRecipientType
        );
        const typeSubmittedCount = recipientsByType.filter((r: any) => r.submission_status === "Submitted").length;
        const typePendingCount = recipientsByType.filter((r: any) => r.submission_status === "Pending").length;

        const filteredRecipients = recipientsByType.filter((r: any) => {
          if (analyticsSubmissionState !== "all" && r.submission_status !== analyticsSubmissionState) return false;
          if (
            analyticsStatusFilter !== "All Status" &&
            (r.submission_status !== "Submitted" || r.overall_experience !== analyticsStatusFilter)
          ) {
            return false;
          }
          if (
            analyticsSearch &&
            !`${r.respondent_name || ""} ${r.enrollment_no || r.respondent_meta || ""} ${r.student_email || r.company_email || r.respondent_email || ""} ${r.department_code || r.respondent_group || ""}`
              .toLowerCase()
              .includes(analyticsSearch.toLowerCase())
          ) {
            return false;
          }
          return true;
        });

        const ratingTicks = [
          { num: 1, label: "(Very Easy)" },
          { num: 2, label: "(Easy)" },
          { num: 3, label: "(Moderate)" },
          { num: 4, label: "(Difficult)" },
          { num: 5, label: "(Very Difficult)" },
        ];
        const ratingPcts = ratingTicks.map((t) => ({
          ...t,
          pct:
            submittedTotal > 0
              ? Math.round(((analytics.ratingBreakdown?.[t.num] || 0) / submittedTotal) * 100)
              : 0,
        }));
        const maxRatingPct = Math.max(...ratingPcts.map((p) => p.pct), 50);

        return (
          <div className="space-y-5">
            {/* Breadcrumb + Top Header Bar matching Image 2 */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] font-medium">
                <button type="button" onClick={() => setStep("list")} className="hover:text-[#0756D9]">
                  Feedback
                </button>
                <span>&gt;</span>
                <span className="text-[#14233B] font-semibold">{aForm.title}</span>
                <span>&gt;</span>
                <span>Submission Status &amp; Analytics</span>
              </div>

              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-6 h-6 text-[#0756D9]" />
                    <h1 className="ph-page-title">
                      Feedback Submission Status &amp; Analytics
                    </h1>
                  </div>
                  <p className="text-[14px] text-[#64748B] mt-1">
                    Track which students and companies have submitted or are pending, plus form analytics.
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Layers className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                    <select
                      value={analyticsDept}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAnalyticsDept(val);
                        openAnalytics(aForm.id, val, analyticsBatch, false);
                      }}
                      className="pl-8 pr-7 py-2 rounded-xl border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B]"
                    >
                      <option>All Departments</option>
                      {Array.from(new Set(["CSE", "IT", "ECE", "ME", "CE", "Finance", ...(analytics.filterOptions?.departments || [])])).map(
                        (d: string) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                    <select
                      value={analyticsBatch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAnalyticsBatch(val);
                        openAnalytics(aForm.id, analyticsDept, val, false);
                      }}
                      className="pl-8 pr-7 py-2 rounded-xl border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B]"
                    >
                      <option>All Batches</option>
                      {Array.from(new Set(["2022 – 26", "2023 – 27", "2024 – 28", ...(analytics.filterOptions?.batches || [])])).map(
                        (b: string) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      exportRowsToCsv(
                        `${aForm.title.replace(/\s+/g, "_")}_Submission_Status.csv`,
                        filteredRecipients.map((r: any) => ({
                          Recipient: r.respondent_name,
                          Type: r.recipient_type === "company" ? "Company" : "Student",
                          RollNoOrRep: r.enrollment_no || r.respondent_meta || "-",
                          DepartmentOrIndustry: r.department_code || r.respondent_group || "-",
                          Batch: r.batch_label || "-",
                          SubmissionStatus: r.submission_status,
                          SubmittedOn: r.submitted_at || "-",
                          OverallExperience: r.overall_experience || "-",
                          Rating: r.difficulty_rating ?? "-",
                        }))
                      );
                      toast("Submission status exported to CSV!");
                    }}
                    className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Export PDF
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Form Overview Card matching Image 2 */}
            <div className="ph-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-bold text-[#14233B]">{aForm.title}</h2>
                    <StatusBadge status={aForm.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      {aForm.form_type || "Interview Feedback"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(aForm.published_at || aForm.created_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {sStats.assigned > 0 ? `${sStats.assigned} Students` : ""}
                      {sStats.assigned > 0 && cStats.assigned > 0 ? " & " : ""}
                      {cStats.assigned > 0 ? `${cStats.assigned} Companies` : ""}
                      {assignedTotal === 0 ? "0 Recipients" : ""}
                    </span>
                  </div>
                </div>
              </div>

              <div className="no-print flex items-center gap-2.5 relative">
                <button
                  type="button"
                  onClick={() => setStep("list")}
                  className="px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-slate-50 text-[#14233B] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewFormSnapshot({
                      title: aForm.title,
                      description: aForm.description || "",
                      audience: aForm.target_audience || "students",
                      questions: aQs,
                    });
                    setPreviewOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-[#EDF4FD] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview Form
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(aForm)}
                  className="px-3.5 py-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-[#EDF4FD] text-[#0756D9] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Form
                </button>
                <button
                  type="button"
                  onClick={() => setAnalyticsMenuOpen((v) => !v)}
                  className="p-2 rounded-xl border border-[#D8E3F0] bg-white hover:bg-slate-50 text-slate-600"
                  aria-label="More Actions"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                {analyticsMenuOpen && (
                  <div className="absolute right-0 top-11 w-44 bg-white rounded-xl border border-[#D8E3F0] shadow-xl py-1.5 z-30 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setAnalyticsMenuOpen(false);
                        setStep("list");
                      }}
                      className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-[#F4F8FF] hover:text-[#0756D9] flex items-center gap-2 font-medium"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back to All Forms
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setAnalyticsMenuOpen(false);
                        await toggleFormStatus(aForm);
                        openAnalytics(aForm.id, analyticsDept, analyticsBatch, false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-rose-50 hover:text-rose-600 flex items-center gap-2 font-medium"
                    >
                      <Power className="w-3.5 h-3.5" /> {aForm.status === "Closed" ? "Reopen Form" : "Close Form"}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 4 KPI Cards Row (Assigned, Submitted, Pending, wide Response Rate) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-2 ph-card p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EDF4FD] text-[#0756D9] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600">Assigned</div>
                  <div className="text-xl font-bold text-[#14233B]">{assignedTotal}</div>
                  <div className="text-[10px] text-[#64748B]">
                    {sStats.assigned} Stu • {cStats.assigned} Comp
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 ph-card p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600">Submitted</div>
                  <div className="text-xl font-bold text-[#14233B]">{submittedTotal}</div>
                  <div className="text-[10px] text-emerald-700">
                    {sStats.submitted} Stu • {cStats.submitted} Comp
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 ph-card p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Hourglass className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600">Pending</div>
                  <div className="text-xl font-bold text-[#14233B]">{analytics.stats?.pending ?? 0}</div>
                  <div className="text-[10px] text-amber-700">
                    {sStats.pending} Stu • {cStats.pending} Comp
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-6 ph-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <PieChart className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-slate-600">Response Rate</div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xl font-bold text-[#14233B] shrink-0">{respRate}%</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, respRate)}%` }}
                      />
                    </div>
                    <span className="text-xs text-[#64748B] font-medium shrink-0">
                      {submittedTotal} of {assignedTotal} responses
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Question Breakdown Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Q1 Donut */}
              <div className="ph-card p-5 space-y-3">
                <div className="font-bold text-xs sm:text-[13px] text-[#14233B]">Q1. {q1Title}</div>
                {aq.hasMc === false ? (
                  <p className="text-xs text-slate-400 py-10 text-center">No multiple-choice question in this form.</p>
                ) : (
                  <SvgDonutChart
                    centerValue={submittedTotal}
                    centerLabel="Responses"
                    segments={expEntries.map(([label, val], idx) => ({
                      label: `${label} –`,
                      value: val || 0,
                      color: donutColors[idx % donutColors.length],
                    }))}
                  />
                )}
              </div>

              {/* Q2 Horizontal Bars */}
              <div className="ph-card p-5 space-y-3">
                <div>
                  <div className="font-bold text-xs sm:text-[13px] text-[#14233B]">Q2. {q2Title}</div>
                  <div className="text-[11px] text-[#64748B]">(Select all that apply)</div>
                </div>
                {aq.hasCb === false ? (
                  <p className="text-xs text-slate-400 py-10 text-center">No checkbox question in this form.</p>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    {areaEntries.map(([area, count]) => {
                      const pct = submittedTotal > 0 ? Math.round((count / submittedTotal) * 100) : 0;
                      return (
                        <div key={area} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-3 font-medium text-slate-700 truncate">{area}</span>
                          <div className="col-span-6 h-3 rounded-full bg-[#EEF4FF] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0756D9]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="col-span-3 text-right font-semibold text-[#14233B] tabular-nums">
                            {count} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Q3 Difficulty Area Chart + Avg Rating Badge */}
              <div className="ph-card p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs sm:text-[13px] text-[#14233B]">Q3. {q3Title}</div>
                    <div className="text-[11px] text-[#64748B]">(1 – 5 Star Scale)</div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] shrink-0 text-right">
                    <div className="text-[10px] font-semibold text-[#64748B]">Avg. Rating</div>
                    <div className="text-xs font-bold text-[#14233B] flex items-center gap-1">
                      <span className="text-amber-400">★</span> {analytics.stats?.avgRating ?? 0} / 5
                    </div>
                  </div>
                </div>

                {aq.hasRating === false ? (
                  <p className="text-xs text-slate-400 py-10 text-center">No star-rating question in this form.</p>
                ) : (
                  <svg viewBox="0 0 340 165" className="w-full h-40">
                    <defs>
                      <linearGradient id="fbDiffFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {[0, 10, 20, 30, 40, 50].map((tick) => {
                      const y = 122 - (tick / maxRatingPct) * 96;
                      return (
                        <g key={tick}>
                          <line x1="34" y1={y} x2="325" y2={y} stroke="#D8E3F0" strokeDasharray="3 3" />
                          <text x="27" y={y + 3} textAnchor="end" fontSize="9" fill="#64748B">
                            {tick}%
                          </text>
                        </g>
                      );
                    })}
                    {(() => {
                      const coords = ratingPcts.map((p, i) => {
                        const x = 52 + (i / (ratingPcts.length - 1)) * 255;
                        const y = 122 - (p.pct / maxRatingPct) * 96;
                        return { ...p, x, y };
                      });
                      const linePts = coords.map((c) => `${c.x},${c.y}`).join(" ");
                      const areaPts = `${coords[0].x},122 ${linePts} ${coords[coords.length - 1].x},122`;
                      return (
                        <>
                          <polygon fill="url(#fbDiffFill)" points={areaPts} />
                          <polyline fill="none" stroke="#0756D9" strokeWidth="2.5" points={linePts} />
                          {coords.map((c) => (
                            <g key={c.num}>
                              <circle cx={c.x} cy={c.y} r="3.8" fill="#FFFFFF" stroke="#0756D9" strokeWidth="2.2" />
                              <text x={c.x} y={c.y - 8} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#14233B">
                                {c.pct}%
                              </text>
                              <text x={c.x} y="139" textAnchor="middle" fontSize="9" fontWeight="600" fill="#334155">
                                {c.num}
                              </text>
                              <text x={c.x} y="151" textAnchor="middle" fontSize="7.8" fill="#64748B">
                                {c.label}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                )}
              </div>
            </div>

            {/* Recipient Submission Status & Responses Table Card */}
            <div className="ph-card p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-bold text-base text-[#14233B]">
                  <Users className="w-5 h-5 text-[#0756D9]" />
                  <span>Submission Status — Students &amp; Companies ({filteredRecipients.length})</span>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2.5">
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={analyticsSearch}
                      onChange={(e) => setAnalyticsSearch(e.target.value)}
                      placeholder="Search student, company, roll no..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E3F0] text-xs"
                    />
                  </div>
                  <select
                    value={analyticsStatusFilter}
                    onChange={(e) => setAnalyticsStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#D8E3F0] bg-white text-xs font-medium text-[#14233B]"
                  >
                    <option>All Status</option>
                    <option>Excellent</option>
                    <option>Good</option>
                    <option>Average</option>
                    <option>Poor</option>
                  </select>
                </div>
              </div>

              {/* Separate Student & Company Status Breakdown + Filter Pills */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FBFF] border border-[#D8E3F0]">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {(
                    [
                      { key: "all", label: `All Recipients (${allRecipients.length})` },
                      { key: "student", label: `Students (${sStats.assigned})` },
                      { key: "company", label: `Companies (${cStats.assigned})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setAnalyticsRecipientType(t.key)}
                      className={`px-3 py-1.5 rounded-lg font-semibold border transition ${
                        analyticsRecipientType === t.key
                          ? "bg-[#0756D9] text-white border-[#0756D9]"
                          : "bg-white text-slate-600 border-[#D8E3F0] hover:bg-slate-50"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {(
                    [
                      { key: "all", label: `All (${recipientsByType.length})`, cls: "bg-[#14233B] text-white border-[#14233B]" },
                      { key: "Submitted", label: `Submitted (${typeSubmittedCount})`, cls: "bg-emerald-600 text-white border-emerald-600" },
                      { key: "Pending", label: `Pending (${typePendingCount})`, cls: "bg-amber-500 text-white border-amber-500" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setAnalyticsSubmissionState(s.key)}
                      className={`px-3 py-1.5 rounded-lg font-semibold border transition ${
                        analyticsSubmissionState === s.key
                          ? s.cls
                          : "bg-white text-slate-600 border-[#D8E3F0] hover:bg-slate-50"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D8E3F0] bg-[#EBF1FD] text-[11px] font-semibold text-[#14233B]">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Recipient</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Roll No. / Rep</th>
                      <th className="py-2.5 px-3">Dept / Industry</th>
                      <th className="py-2.5 px-3">Batch</th>
                      <th className="py-2.5 px-3">Submission Status</th>
                      <th className="py-2.5 px-3">Submitted On</th>
                      <th className="py-2.5 px-3">Summary</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecipients.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-400">
                          No recipients matched your current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredRecipients.map((r: any, idx: number) => (
                        <tr
                          key={`${r.recipient_type}-${r.student_id || r.company_id || r.assignment_id || idx}`}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="py-3 px-3 text-[#64748B]">{idx + 1}</td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#14233B]">{r.respondent_name}</div>
                            {(r.respondent_email || r.student_email || r.company_email) && (
                              <div className="text-[11px] text-[#64748B]">
                                {r.respondent_email || r.student_email || r.company_email}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {r.recipient_type === "company" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-50 text-[#7C3AED] border border-violet-200">
                                <Building2 className="w-3 h-3" /> Company
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCEBFC] text-[#0756D9] border border-[#BFD7F8]">
                                <GraduationCap className="w-3 h-3" /> Student
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600">{r.enrollment_no || r.respondent_meta || "–"}</td>
                          <td className="py-3 px-3 text-slate-600">{r.department_code || r.respondent_group || "–"}</td>
                          <td className="py-3 px-3 text-slate-600">{r.batch_label || "–"}</td>
                          <td className="py-3 px-3">
                            <StatusBadge status={r.submission_status || (r.submitted_at ? "Submitted" : "Pending")} />
                          </td>
                          <td className="py-3 px-3 text-[#64748B]">
                            {r.submitted_at
                              ? new Date(r.submitted_at).toLocaleString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: true,
                                })
                              : "Not submitted yet"}
                          </td>
                          <td className="py-3 px-3">
                            {r.submission_status === "Submitted" ? (
                              <div className="flex items-center gap-1.5">
                                {r.overall_experience && <StatusBadge status={r.overall_experience} />}
                                {r.difficulty_rating !== null && r.difficulty_rating !== undefined && (
                                  <span className="font-semibold text-[#14233B] whitespace-nowrap">
                                    {r.difficulty_rating} <span className="text-amber-400">★</span>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">–</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {r.submission_status === "Submitted" ? (
                              <button
                                type="button"
                                onClick={() => setSelectedResponse(r)}
                                className="px-3 py-1.5 rounded-lg border border-[#D8E3F0] hover:bg-[#EDF4FD] text-[#0756D9] font-semibold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> View Response
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-amber-600">Awaiting submission</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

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
        <FeedbackFormFields questions={activePreview.questions} answers={{}} readOnly />
      </Modal>

      {/* Response Detail Modal */}
      <Modal
        open={Boolean(selectedResponse)}
        onClose={() => setSelectedResponse(null)}
        title={
          selectedResponse
            ? `${selectedResponse.respondent_name || selectedResponse.recipient_name} (${
                selectedResponse.responder_type || selectedResponse.recipient_type || "recipient"
              })`
            : ""
        }
        subtitle={
          selectedResponse
            ? [
                selectedResponse.enrollment_no || selectedResponse.respondent_meta || selectedResponse.recipient_meta,
                selectedResponse.department_code || selectedResponse.respondent_group || selectedResponse.recipient_group,
                selectedResponse.batch_label,
              ]
                .filter(Boolean)
                .join(" • ") || undefined
            : undefined
        }
      >
        {selectedResponse && (
          <FeedbackResponseDetailContent questions={selectedModalQuestions} response={selectedResponse} />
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
