"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Upload,
  Users,
  Search,
  Check,
  Send,
  AlertTriangle,
  Plus,
  Mail,
  Phone,
  GraduationCap,
  Award,
  Building2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Modal } from "@/components/ui";

/* ------------------------------------------------------------------
   1. Edit Interview Drive / Create New Drive Modal
------------------------------------------------------------------- */
export function EditDriveModal({
  open,
  drive,
  mode = "edit",
  onClose,
  onSave,
  submitting,
}: {
  open: boolean;
  drive: any;
  mode?: "edit" | "create";
  onClose: () => void;
  onSave: (payload: {
    title: string;
    roleTitle: string;
    batchYear: string;
    packageCtc: string;
    location: string;
    description: string;
  }) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [batchYear, setBatchYear] = useState("2026 Batch");
  const [packageCtc, setPackageCtc] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) {
      if (mode === "edit" && drive) {
        setTitle(drive.title || "");
        setRoleTitle(drive.role_title || "");
        setBatchYear(drive.batch_year || "2026 Batch");
        setPackageCtc(drive.package_ctc || "");
        setLocation(drive.location || "");
        setDescription(drive.description || "");
      } else {
        setTitle(drive?.title || "");
        setRoleTitle("");
        setBatchYear("2026 Batch");
        setPackageCtc("");
        setLocation("On-Campus & Online");
        setDescription("");
      }
    }
  }, [open, drive, mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTitle.trim()) return;
    onSave({
      title: title.trim() || drive?.title || "Company Interview",
      roleTitle: roleTitle.trim(),
      batchYear: batchYear.trim() || "2026 Batch",
      packageCtc: packageCtc.trim(),
      location: location.trim(),
      description: description.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "create" ? "Create New Interview Drive" : "Edit Interview Details"}
      subtitle="Update the role, batch, package, and interview pipeline overview."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Company / Drive Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., TechNova Solutions"
              className="ph-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">
              Job Role / Position <span className="text-rose-500">*</span>
            </label>
            <input
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Graduate Engineer Trainee"
              className="ph-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Target Batch</label>
            <input
              value={batchYear}
              onChange={(e) => setBatchYear(e.target.value)}
              placeholder="e.g., 2026 Batch"
              className="ph-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Package / CTC</label>
            <input
              value={packageCtc}
              onChange={(e) => setPackageCtc(e.target.value)}
              placeholder="e.g., ₹8.5 LPA"
              className="ph-input"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Interview Mode / Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., On-Campus & Online"
            className="ph-input"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Description / Notes</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add role details, eligibility, or instructions for your interview panel..."
            className="ph-input"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="ph-btn-primary px-4 py-2 text-xs">
            <Check className="w-3.5 h-3.5" />
            {submitting ? "Saving..." : mode === "create" ? "Create Drive" : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   2. Add / Schedule / Edit Round Modal
------------------------------------------------------------------- */
const ROUND_PRESETS = [
  "Aptitude Test",
  "Coding Assessment",
  "Group Discussion",
  "Personal Interview",
  "Technical Interview",
  "CEO Interview",
  "HR Interview",
  "Final Selection",
];

export function RoundFormModal({
  open,
  round,
  onClose,
  onSubmit,
  submitting,
}: {
  open: boolean;
  round: any | null;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    status: "Completed" | "In Progress" | "Upcoming" | "Pending";
    mode: "Online" | "Offline";
    scheduledDate: string;
    scheduledTime: string;
    duration: string;
    venueLocation: string;
    notes: string;
  }) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<"Completed" | "In Progress" | "Upcoming" | "Pending">("Upcoming");
  const [mode, setMode] = useState<"Online" | "Offline">("Online");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [duration, setDuration] = useState("");
  const [venueLocation, setVenueLocation] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      if (round) {
        setTitle(round.title || "");
        setStatus((round.status as any) || "Upcoming");
        setMode(round.mode === "Offline" ? "Offline" : "Online");
        setScheduledDate(round.scheduled_date || "");
        setScheduledTime(round.scheduled_time || "");
        setDuration(round.duration || "");
        setVenueLocation(round.venue_location || "");
        setNotes(round.notes || "");
      } else {
        setTitle("");
        setStatus("Upcoming");
        setMode("Online");
        setScheduledDate("");
        setScheduledTime("");
        setDuration("");
        setVenueLocation("");
        setNotes("");
      }
    }
  }, [open, round]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      status,
      mode,
      scheduledDate,
      scheduledTime,
      duration: duration.trim(),
      venueLocation: mode === "Offline" ? venueLocation.trim() : "",
      notes: notes.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={round ? `Schedule / Edit – ${round.title}` : "Add Interview Round"}
      subtitle={
        round
          ? "Update the round schedule, mode, status, and meeting room link."
          : "Create a new round in your interview pipeline (e.g., HR Interview, GD, Coding Test)."
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">
              Round Name <span className="text-rose-500">*</span>
            </label>
            <input
              required
              list="interview-round-presets"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., HR Interview"
              className="ph-input"
            />
            <datalist id="interview-round-presets">
              {ROUND_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {["Aptitude Test", "Personal Interview", "HR Interview", "GD"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setTitle(chip)}
                  className="px-2 py-0.5 rounded bg-[#EDF4FD] hover:bg-[#DCEBFC] text-[#0756D9] text-[10px] font-semibold"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Round Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="ph-input bg-white"
            >
              <option value="In Progress">In Progress</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#14233B] mb-1.5">Interview Mode</label>
            <div className="flex items-center gap-4 pt-1">
              {(["Online", "Offline"] as const).map((m) => (
                <label key={m} className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[#14233B]">
                  <input
                    type="radio"
                    name="pipelineRoundMode"
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="text-[#0756D9]"
                  />
                  <span>{m === "Online" ? "Online (Built-in Meet)" : "Offline (Venue)"}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Duration</label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g., 60 Minutes"
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Date</label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Time</label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="10:30 AM"
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
              />
            </div>
          </div>
        </div>

        {mode === "Offline" && (
          <div>
            <label className="block font-semibold text-[#14233B] mb-1">Venue / Location</label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
              <input
                value={venueLocation}
                onChange={(e) => setVenueLocation(e.target.value)}
                placeholder="Campus Auditorium, Seminar Hall, or Office Address..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#D8E3F0] bg-white text-xs"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Instructions / Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Guidelines, panelists, or syllabus notes..."
            className="ph-input"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="ph-btn-primary px-4 py-2 text-xs">
            <Plus className="w-3.5 h-3.5" />
            {submitting ? "Saving..." : round ? "Save Round" : "Create Round"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   3. Upload Results (CSV / Excel Paste) Modal
------------------------------------------------------------------- */
export function UploadResultsModal({
  open,
  roundTitle,
  onClose,
  onUpload,
  submitting,
}: {
  open: boolean;
  roundTitle: string;
  onClose: () => void;
  onUpload: (rows: Array<{ identifier: string; marks?: string; status?: string }>) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [rawText, setRawText] = useState("");

  useEffect(() => {
    if (open) setRawText("");
  }, [open]);

  const parsedRows = useMemo(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const results: Array<{ identifier: string; marks?: string; status?: string }> = [];
    for (const line of lines) {
      const cols = line.includes("\t") ? line.split("\t") : line.split(",");
      const id = String(cols[0] || "").trim();
      if (!id || id.toLowerCase() === "roll no" || id.toLowerCase() === "enrollment_no") continue;
      results.push({
        identifier: id,
        marks: cols[1] ? String(cols[1]).trim() : undefined,
        status: cols[2] ? String(cols[2]).trim() : undefined,
      });
    }
    return results;
  }, [rawText]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setRawText(String(reader.result || ""));
    reader.readAsText(f);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedRows.length === 0) return;
    onUpload(parsedRows);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Upload Results – ${roundTitle}`}
      subtitle="Upload a CSV exported from Excel or paste Roll No / Name, Marks, and Status (Shortlisted, Selected, Rejected, On Hold)."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-[#BFD4F2] bg-[#F8FBFF] hover:border-[#0756D9] cursor-pointer transition">
          <Upload className="w-6 h-6 text-[#0756D9]" />
          <span className="font-semibold text-[#14233B]">Choose CSV / TSV Spreadsheet File</span>
          <span className="text-[11px] text-[#64748B]">Columns: Roll No or Student Name, Score (e.g. 88 / 100), Status</span>
          <input type="file" accept=".csv,.tsv,.txt" onChange={handleFile} className="hidden" />
        </label>

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">
            Or Paste Rows Directly ({parsedRows.length} row(s) detected)
          </label>
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={"ABCIT23001, 88 / 100, Shortlisted\nABCIT23002, 46 / 100, Rejected"}
            className="ph-input font-mono text-[11px]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
            Cancel
          </button>
          <button
            type="submit"
            disabled={parsedRows.length === 0 || submitting}
            className="ph-btn-primary px-4 py-2 text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            {submitting ? "Uploading..." : `Apply to ${parsedRows.length} Candidate(s)`}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   4. Add / Remove Candidates in Current Round Modal
------------------------------------------------------------------- */
export function ManageRoundCandidatesModal({
  open,
  roundTitle,
  poolCandidates,
  existingStudentIds,
  onClose,
  onApply,
  submitting,
}: {
  open: boolean;
  roundTitle: string;
  poolCandidates: any[];
  existingStudentIds: number[];
  onClose: () => void;
  onApply: (addIds: number[], removeIds: number[]) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [checkedIds, setCheckedIds] = useState<number[]>([]);

  useEffect(() => {
    if (open) {
      setCheckedIds(existingStudentIds);
      setSearch("");
    }
  }, [open, existingStudentIds]);

  const filtered = useMemo(() => {
    return poolCandidates.filter((c) => {
      if (!search) return true;
      return `${c.full_name} ${c.enrollment_no} ${c.college_name} ${c.department_code}`
        .toLowerCase()
        .includes(search.toLowerCase());
    });
  }, [poolCandidates, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const prevSet = new Set(existingStudentIds);
    const nextSet = new Set(checkedIds);
    const addIds = checkedIds.filter((id) => !prevSet.has(id));
    const removeIds = existingStudentIds.filter((id) => !nextSet.has(id));
    onApply(addIds, removeIds);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Add / Remove Candidates – ${roundTitle}`}
      subtitle="Select candidates from connected partner colleges to include in this round."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSave} className="space-y-3 text-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, roll no, college, or branch..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D8E3F0] text-xs"
          />
        </div>

        <div className="max-h-72 overflow-y-auto border border-[#D8E3F0] rounded-xl divide-y divide-[#D8E3F0]/70">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[#64748B]">
              No eligible candidates found in connected colleges.
            </div>
          ) : (
            filtered.map((c) => {
              const checked = checkedIds.includes(c.id);
              return (
                <label
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#EAF3FF]/60 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedIds((prev) =>
                          prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                        )
                      }
                      className="rounded border-slate-300 text-[#0756D9]"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#14233B] truncate">{c.full_name}</div>
                      <div className="text-[11px] text-[#64748B] truncate">
                        {c.enrollment_no} • {c.college_name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-[#EDF4FD] text-[#0756D9] font-semibold text-[11px]">
                      {c.department_code || "—"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#16A34A] font-semibold text-[11px]">
                      {Number(c.cgpa || 0).toFixed(1)}
                    </span>
                  </div>
                </label>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#D8E3F0]">
          <span className="text-[#64748B] font-medium">{checkedIds.length} candidate(s) selected</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ph-btn-primary px-4 py-2 text-xs">
              <Users className="w-3.5 h-3.5" />
              {submitting ? "Updating..." : "Update Candidates"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   5. Edit Decisions & Marks Modal (Single or Batch)
------------------------------------------------------------------- */
export function EditDecisionsModal({
  open,
  candidates,
  onClose,
  onSave,
  submitting,
}: {
  open: boolean;
  candidates: any[];
  onClose: () => void;
  onSave: (payload: {
    action: "Select" | "Next Round" | "Reject" | "Hold" | "In Review" | "Update";
    marks?: string;
    remarks?: string;
  }) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [action, setAction] = useState<"Select" | "Next Round" | "Reject" | "Hold" | "In Review" | "Update">("Update");
  const [marks, setMarks] = useState("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (open) {
      if (candidates.length === 1 && candidates[0]) {
        setMarks(candidates[0].marks || "");
        setRemarks(candidates[0].remarks || "");
      } else {
        setMarks("");
        setRemarks("");
      }
      setAction("Update");
    }
  }, [open, candidates]);

  const titleName =
    candidates.length === 1 ? candidates[0]?.full_name || "Candidate" : `${candidates.length} Selected Candidates`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      action,
      marks: marks.trim() ? marks.trim() : candidates.length === 1 ? "" : undefined,
      remarks: remarks.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Edit Decision – ${titleName}`}
      subtitle="Update candidate score, remarks, or interview round decision."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Decision / Status</label>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value as any)}
            className="ph-input bg-white"
          >
            <option value="Update">Keep Current Status (Update Marks / Remarks Only)</option>
            <option value="Next Round">Shortlist &amp; Move to Next Round</option>
            <option value="Select">Selected (Final Offer)</option>
            <option value="Hold">On Hold</option>
            <option value="Reject">Rejected</option>
            <option value="In Review">In Review</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Marks / Score</label>
          <input
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            placeholder="e.g., 88 / 100"
            className="ph-input"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#14233B] mb-1">Reviewer Remarks</label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Interview evaluation notes..."
            className="ph-input"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="ph-btn-primary px-4 py-2 text-xs">
            <Check className="w-3.5 h-3.5" />
            {submitting ? "Updating..." : "Apply Update"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   6. Quick Candidate Preview Modal (Eye icon)
------------------------------------------------------------------- */
export function CandidateQuickPreviewModal({
  open,
  candidate,
  onClose,
  onOpenMessenger,
  onEditMarks,
}: {
  open: boolean;
  candidate: any | null;
  onClose: () => void;
  onOpenMessenger: (candidate: any) => void;
  onEditMarks: (candidate: any) => void;
}) {
  if (!candidate) return null;
  const cv = candidate.cv_data || {};
  const skills: string[] = Array.isArray(cv.skills) ? cv.skills : Array.isArray(candidate.skills) ? candidate.skills : [];
  const education: any[] = Array.isArray(cv.education) ? cv.education : [];
  const projects: any[] = Array.isArray(cv.projects) ? cv.projects : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={candidate.full_name}
      subtitle={`${candidate.enrollment_no} • ${candidate.college_name} • ${candidate.department_code || "Branch"}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#EDF4FD] border border-[#D8E3F0]">
          <div className="flex items-center gap-2 text-[#14233B]">
            <Mail className="w-3.5 h-3.5 text-[#0756D9]" />
            <span className="truncate">{candidate.email || "—"}</span>
          </div>
          <div className="flex items-center gap-2 text-[#14233B]">
            <Phone className="w-3.5 h-3.5 text-[#0756D9]" />
            <span>{candidate.mobile || "—"}</span>
          </div>
          <div className="flex items-center gap-2 font-semibold text-[#14233B]">
            <Award className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>CGPA: {Number(candidate.cgpa || 0).toFixed(1)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-lg border border-[#D8E3F0]">
            <div className="text-[11px] text-[#64748B]">10th %</div>
            <div className="font-bold text-[#14233B]">{candidate.tenth_percent || "—"}%</div>
          </div>
          <div className="p-2.5 rounded-lg border border-[#D8E3F0]">
            <div className="text-[11px] text-[#64748B]">12th %</div>
            <div className="font-bold text-[#14233B]">{candidate.twelfth_percent || "—"}%</div>
          </div>
          <div className="p-2.5 rounded-lg border border-[#D8E3F0]">
            <div className="text-[11px] text-[#64748B]">Round Marks</div>
            <div className="font-bold text-[#0756D9]">{candidate.marks || "Not Graded"}</div>
          </div>
          <div className="p-2.5 rounded-lg border border-[#D8E3F0]">
            <div className="text-[11px] text-[#64748B]">Round Status</div>
            <div className="font-bold text-[#14233B]">{candidate.round_status}</div>
          </div>
        </div>

        {skills.length > 0 && (
          <div>
            <div className="font-semibold text-[#14233B] mb-1.5">Key Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#0756D9] font-semibold text-[11px]"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div>
            <div className="font-semibold text-[#14233B] mb-1.5 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#0756D9]" /> Education
            </div>
            <div className="space-y-1.5">
              {education.map((ed, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[#F8FBFF] border border-[#D8E3F0] flex justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#14233B]">{ed.qualification || ed.degree}</div>
                    <div className="text-[#64748B]">{ed.institute || ed.institution}</div>
                  </div>
                  <div className="text-right font-semibold text-[#0756D9]">{ed.percentage || ed.cgpaOrPercent}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {projects.length > 0 && (
          <div>
            <div className="font-semibold text-[#14233B] mb-1.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#0756D9]" /> Projects
            </div>
            <div className="space-y-1.5">
              {projects.map((p, idx) => (
                <div key={idx} className="p-2.5 rounded-lg border border-[#D8E3F0]">
                  <div className="font-semibold text-[#14233B]">{p.title}</div>
                  <div className="text-[#64748B] mt-0.5">{p.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button
            type="button"
            onClick={() => onOpenMessenger(candidate)}
            className="ph-btn-secondary px-3.5 py-2 text-xs"
          >
            <Mail className="w-3.5 h-3.5" /> Message Candidate
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEditMarks(candidate);
            }}
            className="ph-btn-primary px-4 py-2 text-xs"
          >
            Update Marks / Decision
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   7. Publish Round Results Confirmation Modal
------------------------------------------------------------------- */
export function PublishRoundConfirmModal({
  open,
  roundTitle,
  counts,
  onClose,
  onConfirm,
  publishing,
}: {
  open: boolean;
  roundTitle: string;
  counts: { shortlisted: number; selected: number; rejected: number; onHold: number };
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  publishing?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Publish Round Results – ${roundTitle}`}
      subtitle="Published results update candidate status across partner colleges and student notifications."
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] p-2.5 text-center">
            <div className="text-base font-bold text-[#0756D9]">{counts.shortlisted}</div>
            <div className="text-[11px] text-[#64748B]">Next Round</div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-center">
            <div className="text-base font-bold text-[#16A34A] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {counts.selected}
            </div>
            <div className="text-[11px] text-[#64748B]">Selected</div>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-center">
            <div className="text-base font-bold text-[#DC2626] inline-flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> {counts.rejected}
            </div>
            <div className="text-[11px] text-[#64748B]">Rejected</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-center">
            <div className="text-base font-bold text-amber-700">{counts.onHold}</div>
            <div className="text-[11px] text-[#64748B]">On Hold</div>
          </div>
        </div>

        <div className="rounded-xl bg-[#EDF4FD] border border-[#D8E3F0] p-3 flex items-start gap-2 text-[#14233B]">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span>
            Confirm publishing decisions for <strong>{roundTitle}</strong>? Respective students and placement cells will be notified immediately.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8E3F0]">
          <button type="button" onClick={onClose} className="ph-btn-secondary px-4 py-2 text-xs">
            Cancel
          </button>
          <button type="button" disabled={publishing} onClick={onConfirm} className="ph-btn-primary px-4 py-2 text-xs">
            <Send className="w-3.5 h-3.5" />
            {publishing ? "Publishing..." : "Publish Round Results"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
