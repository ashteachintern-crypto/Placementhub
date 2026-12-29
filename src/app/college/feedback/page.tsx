"use client";

import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  KpiCard,
  Modal,
  StatusBadge,
  SvgDonutChart,
  SvgLineChart,
  exportRowsToCsv,
  useToast,
} from "@/components/ui";

type BuilderStep = "list" | "builder" | "selectAudience" | "analytics";
type AudienceChoice = "students" | "companies" | "both";

export default function CollegeFeedbackPage() {
  const { toast } = useToast();
  const [step, setStep] = useState<BuilderStep>("list");
  const [listTab, setListTab] = useState<"forms" | "direct">("forms");
  const [forms, setForms] = useState<any[]>([]);
  const [directFeedbacks, setDirectFeedbacks] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("All");

  // Form Builder State (matching uploaded image)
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
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState("");
  const [oneResponse, setOneResponse] = useState(true);
  const [showSummary, setShowSummary] = useState(false);
  const [sendNotif, setSendNotif] = useState(true);
  const [newQuestionType, setNewQuestionType] = useState("multiple_choice");
  const [previewOpen, setPreviewOpen] = useState(false);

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

  const startNewForm = () => {
    setEditingFormId(null);
    setTitle("Interview & Placement Feedback");
    setDescription(
      "Share your feedback about the interview process, student performance, and overall experience with our college."
    );
    setTargetAudience("students");
    setSelectedStudentIds([]);
    setSelectedCompanyIds([]);
    setStep("builder");
  };

  const openEditForm = (f: any) => {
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
    setStep("builder");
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
    try {
      const res = await apiFetch(`/feedback/forms/${formId}/analytics`);
      setAnalytics(res);
      setStep("analytics");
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
    setQuestions([
      ...questions,
      {
        id: `q${Date.now()}`,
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

  const filteredForms = forms.filter((f) => {
    if (audienceFilter !== "All" && (f.target_audience || "students") !== audienceFilter) return false;
    if (search && !f.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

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

  return (
    <div className="space-y-6">
      {step === "list" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">College Panel / Feedback</div>
              <div className="flex items-center gap-2.5 mt-1">
                <Star className="w-6 h-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-slate-900">Feedback Forms &amp; Reviews</h1>
              </div>
              <p className="text-sm text-slate-500">
                Create feedback forms for Students and Companies, view analytics, and read company feedback.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={openDirectFeedbackModal}
                className="px-3.5 py-2 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <MessageSquarePlus className="w-4 h-4" /> Give Direct Feedback
              </button>
              <button
                onClick={startNewForm}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create New Form
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiCard icon={<FileText className="w-5 h-5" />} value={kpis.totalForms ?? 0} label="Total Forms" tone="blue" />
            <KpiCard icon={<Users className="w-5 h-5" />} value={kpis.totalAssigned ?? 0} label="Total Assigned" tone="purple" />
            <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} value={kpis.totalSubmitted ?? 0} label="Total Submitted" tone="green" />
            <KpiCard icon={<Building2 className="w-5 h-5" />} value={kpis.companyDirectCount ?? 0} label="Company Reviews" tone="indigo" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setListTab("forms")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                listTab === "forms" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              Feedback Forms ({forms.length})
            </button>
            <button
              onClick={() => setListTab("direct")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                listTab === "direct" ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              Direct Feedback from Companies &amp; College ({directFeedbacks.length})
            </button>
          </div>

          {listTab === "forms" ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search feedback forms..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={audienceFilter}
                  onChange={(e) => setAudienceFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="All">All Audiences</option>
                  <option value="students">Students</option>
                  <option value="companies">Companies</option>
                  <option value="both">Both (Students &amp; Companies)</option>
                </select>
              </div>

              <div className="space-y-3">
                {filteredForms.map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-blue-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-md">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{f.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                          Audience: {f.target_audience || "students"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1">{f.description}</div>
                      <div className="text-[11px] text-slate-400">
                        Created: {new Date(f.created_at).toLocaleDateString("en-GB")} • Assigned:{" "}
                        {f.assigned_students_count > 0 ? `${f.assigned_students_count} Students` : ""}
                        {f.assigned_students_count > 0 && f.assigned_companies_count > 0 ? " & " : ""}
                        {f.assigned_companies_count > 0 ? `${f.assigned_companies_count} Companies` : ""}
                        {f.assigned_count === 0 ? "0 Assigned" : ""}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-xs">
                      <div>
                        <div className="text-slate-400 text-[11px]">Assigned</div>
                        <div className="font-bold text-slate-900">{f.assigned_count}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[11px]">Submitted</div>
                        <div className="font-bold text-emerald-700">{f.submitted_count}</div>
                      </div>
                      <div className="w-32">
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-400">Response Rate</span>
                          <span className="font-bold text-slate-800">{f.responseRate}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${f.responseRate}%` }} />
                        </div>
                      </div>
                      <StatusBadge status={f.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => openEditForm(f)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => openAnalytics(f.id)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> View Analytics
                      </button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/feedback/forms/${f.id}/duplicate`, { method: "POST" });
                          toast("Form duplicated!");
                          loadForms();
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Duplicate Form"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
              {directFeedbacks.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No direct feedback entries yet.</p>
              ) : (
                directFeedbacks.map((df) => (
                  <div key={df.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">
                        {df.sender_role === "company"
                          ? `From Company: ${df.sender_company_name}`
                          : `From College → ${df.target_student_name || df.target_company_name || "Audience"}`}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold capitalize">
                          Target: {df.target_scope}
                          {df.target_student_name ? ` (${df.target_student_name})` : ""}
                        </span>
                        <StatusBadge status={df.overall_experience} />
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                          ★ {df.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-700 bg-white p-3 rounded-lg border border-slate-200">{df.comments}</p>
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">Feedback / Create Feedback Form</div>
              <div className="flex items-center gap-2 mt-1">
                <Star className="w-6 h-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-slate-900">Feedback Form Builder</h1>
              </div>
              <p className="text-sm text-slate-500">
                Create a custom feedback form for selected audience (Students or Companies).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStep("list")}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                onClick={() => setPreviewOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-blue-200 text-blue-700 bg-white hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Live Preview
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              {/* Form Header + Who will fill selector (matching uploaded image!) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-lg font-bold text-slate-900 px-3 py-2 rounded-xl border border-slate-200"
                />
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs text-slate-600 px-3 py-2 rounded-xl border border-slate-200"
                />

                {/* Who will fill this feedback form? * */}
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Users className="w-4 h-4 text-blue-600" />
                    Who will fill this feedback form? <span className="text-rose-500">*</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { key: "students", label: "Students", icon: <GraduationCap className="w-4 h-4" /> },
                        { key: "companies", label: "Companies", icon: <Building2 className="w-4 h-4" /> },
                        { key: "both", label: "Both", icon: <Users className="w-4 h-4" /> },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setTargetAudience(opt.key)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition ${
                          targetAudience === opt.key
                            ? "bg-white border-blue-600 text-blue-700 shadow-sm ring-1 ring-blue-600"
                            : "bg-white/70 border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            targetAudience === opt.key ? "border-blue-600" : "border-slate-300"
                          }`}
                        >
                          {targetAudience === opt.key && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {questions.map((q, idx) => (
                <div key={q.id} className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-6 h-6 rounded-md bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        value={q.text}
                        onChange={(e) =>
                          setQuestions(questions.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item)))
                        }
                        className="flex-1 text-sm font-semibold text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={q.type}
                        onChange={(e) =>
                          setQuestions(questions.map((item, i) => (i === idx ? { ...item, type: e.target.value } : item)))
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="checkboxes">Checkboxes</option>
                        <option value="rating">Rating</option>
                        <option value="long_answer">Long Answer</option>
                      </select>
                      <button
                        onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {(q.type === "multiple_choice" || q.type === "checkboxes") && (
                    <div className="pl-8 space-y-1.5">
                      <div className="flex flex-wrap gap-2">
                        {(q.options || []).map((opt: string, oi: number) => (
                          <input
                            key={oi}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || [])];
                              nextOpts[oi] = e.target.value;
                              setQuestions(questions.map((item, i) => (i === idx ? { ...item, options: nextOpts } : item)));
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs w-36"
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const nextOpts = [...(q.options || []), `Option ${(q.options?.length || 0) + 1}`];
                            setQuestions(questions.map((item, i) => (i === idx ? { ...item, options: nextOpts } : item)));
                          }}
                          className="px-2.5 py-1 rounded-lg border border-dashed border-blue-300 text-blue-600 text-xs font-semibold"
                        >
                          + Option
                        </button>
                      </div>
                    </div>
                  )}
                  {q.type === "rating" && (
                    <div className="pl-8 text-xs text-amber-500">★★★★★ (1 = Very Easy, 5 = Very Difficult)</div>
                  )}
                  {q.type === "long_answer" && (
                    <div className="pl-8">
                      <div className="px-3 py-2 rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                        Enter a detailed response...
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-3.5 py-2 rounded-xl border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Question
                  </button>
                  <select
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="checkboxes">Checkboxes</option>
                    <option value="rating">Rating</option>
                    <option value="long_answer">Long Answer</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveOrPublishForm("Draft")}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => openSelectAudience(editingFormId)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Publish
                  </button>
                </div>
              </div>
            </div>

            {/* Right Form Settings (matching uploaded image!) */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-5 h-fit">
              <h3 className="font-bold text-slate-900">Form Settings</h3>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">Target Audience</div>
                <p className="text-[11px] text-slate-500">Select who will receive and fill this form.</p>
                <div className="px-3.5 py-2 rounded-xl bg-blue-50/70 border border-blue-100 text-xs font-semibold text-blue-800 flex items-center gap-2">
                  {targetAudience === "companies" ? <Building2 className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
                  Selected Audience: {audienceLabel}
                </div>
                <button
                  onClick={() => openSelectAudience(editingFormId)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold flex items-center justify-between hover:bg-blue-100"
                >
                  <span>
                    {targetAudience === "students"
                      ? `Select Students (${selectedStudentIds.length})`
                      : targetAudience === "companies"
                      ? `Select Companies (${selectedCompanyIds.length})`
                      : `Select Students & Companies (${audienceCount})`}
                  </span>
                  <span>&gt;</span>
                </button>
              </div>
              <div className="space-y-3 text-xs pt-3 border-t border-slate-100">
                <div className="font-bold text-slate-800">Form Options</div>
                <label className="flex items-center justify-between">
                  <span>Deadline (Optional)</span>
                  <input type="checkbox" checked={hasDeadline} onChange={(e) => setHasDeadline(e.target.checked)} />
                </label>
                {hasDeadline && (
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                  />
                )}
                <label className="flex items-center justify-between">
                  <span>One response per user</span>
                  <input type="checkbox" checked={oneResponse} onChange={(e) => setOneResponse(e.target.checked)} />
                </label>
                <label className="flex items-center justify-between">
                  <span>Show response summary to audience</span>
                  <input type="checkbox" checked={showSummary} onChange={(e) => setShowSummary(e.target.checked)} />
                </label>
                <label className="flex items-center justify-between">
                  <span>Send notification to selected audience</span>
                  <input type="checkbox" checked={sendNotif} onChange={(e) => setSendNotif(e.target.checked)} />
                </label>
              </div>
            </div>
          </div>
        </>
      )}

      {step === "selectAudience" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">Feedback / {title} / Select Audience &amp; Publish</div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">{title}</h1>
              <p className="text-sm text-slate-500">
                Target Audience: <strong>{audienceLabel}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">1 Create Form ✓</span>
              <span className="px-3 py-1 rounded-full bg-blue-600 text-white">2 Select Audience</span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600">3 Publish</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={audienceSearch}
                onChange={(e) => setAudienceSearch(e.target.value)}
                placeholder="Search students or companies..."
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              {(targetAudience === "students" || targetAudience === "both") && (
                <select
                  value={stuDeptFilter}
                  onChange={(e) => setStuDeptFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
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
                className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold"
              >
                Select All Filtered Audience
              </button>
            </div>

            {(targetAudience === "companies" || targetAudience === "both") && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" /> Select Companies ({selectedCompanyIds.length})
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500 uppercase">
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
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{c.company_name}</td>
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
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-600" /> Select Students ({selectedStudentIds.length})
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500 uppercase">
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
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{s.full_name}</td>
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

            <div className="flex justify-between pt-3 border-t border-slate-100">
              <button
                onClick={() => setStep("builder")}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                ← Back to Form
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => saveOrPublishForm("Draft")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Save as Draft
                </button>
                <button
                  onClick={() => saveOrPublishForm("Published")}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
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
              <div className="text-xs text-slate-500">
                Feedback &gt; {analytics.form.title} &gt; Responses &amp; Analytics
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">Feedback Responses &amp; Analytics</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setStep("list")}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
              >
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
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <div className="font-bold text-xs text-slate-900 mb-3">Q1. Overall Experience</div>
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

            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-2.5">
              <div className="font-bold text-xs text-slate-900 mb-2">Q2. Selected Areas</div>
              {Object.entries(analytics.areaBreakdown || {}).map(([area, count]: [string, any]) => {
                const pct = analytics.stats.submitted > 0 ? Math.round((count / analytics.stats.submitted) * 100) : 0;
                return (
                  <div key={area} className="text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-700">{area}</span>
                      <span className="font-semibold text-slate-900">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="font-bold text-xs text-slate-900">Q3. Rating Breakdown</div>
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

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <div className="font-bold text-sm text-slate-900 mb-3">
              Individual Responses ({analytics.responses.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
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
                    <td className="py-3 px-3 font-semibold text-slate-900">{r.respondent_name}</td>
                    <td className="py-3 px-3 capitalize">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">{r.responder_type}</span>
                    </td>
                    <td className="py-3 px-3">{r.respondent_group || "–"}</td>
                    <td className="py-3 px-3"><StatusBadge status={r.overall_experience} /></td>
                    <td className="py-3 px-3 font-semibold">{r.difficulty_rating} ★</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedResponse(r)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600 font-semibold"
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
        onClose={() => setPreviewOpen(false)}
        title={`Live Preview: ${title}`}
        subtitle={`Target Audience: ${audienceLabel} — ${description}`}
      >
        <div className="space-y-4 text-xs">
          {questions.map((q, idx) => (
            <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="font-semibold text-slate-900">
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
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
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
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
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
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
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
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
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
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
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDirectModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold">
              Send Feedback
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
