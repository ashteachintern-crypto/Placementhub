"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  CalendarCheck,
  Clock,
  MapPin,
  SquarePen,
  Check,
  Send,
  AlertTriangle,
  Users,
  CheckCircle2,
  XCircle,
  Bookmark,
  Info,
} from "lucide-react";
import { Modal } from "@/components/ui";
import { DecisionStatusBadge } from "./CandidateReviewView";

const ROUND_SUGGESTIONS = [
  "Aptitude Test",
  "Coding Assessment",
  "Technical Interview Round 1",
  "Technical Interview Round 2",
  "Group Discussion",
  "HR Interview",
];

/* ------------------------------------------------------------------
   Popup 1: Shortlist Candidate - Next Round
   (Text input with suggestions for Next Round Name - NO dropdown;
    when Offline selected, displays Venue / Location input box)
------------------------------------------------------------------- */
export function ShortlistNextRoundModal({
  open,
  candidates,
  onClose,
  onSubmit,
  submitting,
}: {
  open: boolean;
  candidates: any[];
  onClose: () => void;
  onSubmit: (payload: {
    nextRoundName: string;
    mode: "Online (Meet)" | "Offline";
    scheduledDate: string;
    scheduledTime: string;
    duration: string;
    venueLocation?: string;
    instructions?: string;
  }) => Promise<void> | void;
  submitting?: boolean;
}) {
  const [nextRoundName, setNextRoundName] = useState("Aptitude Test");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mode, setMode] = useState<"Online (Meet)" | "Offline">("Online (Meet)");
  const [scheduledDate, setScheduledDate] = useState("2026-12-18");
  const [scheduledTime, setScheduledTime] = useState("10:30 AM");
  const [duration, setDuration] = useState("60 Minutes");
  const [venueLocation, setVenueLocation] = useState("");
  const [instructions, setInstructions] = useState(
    "The test link will be shared 30 minutes before the scheduled time."
  );

  useEffect(() => {
    if (open && candidates[0]) {
      setNextRoundName(candidates[0].next_round_name || "");
      setMode(candidates[0].round_mode === "Offline" ? "Offline" : "Online (Meet)");
      setScheduledDate(candidates[0].scheduled_date || "2026-12-18");
      setScheduledTime(candidates[0].scheduled_time || "10:30 AM");
      setDuration(candidates[0].duration || "60 Minutes");
      setVenueLocation(candidates[0].venue_location || "");
      setInstructions(
        candidates[0].instructions ||
          "The test link will be shared 30 minutes before the scheduled time."
      );
      setShowSuggestions(false);
    }
  }, [open, candidates]);

  const targetNames =
    candidates.length === 1
      ? candidates[0]?.full_name || "Candidate"
      : `${candidates.length} selected candidates`;

  const matchingSuggestions = ROUND_SUGGESTIONS.filter(
    (s) =>
      !nextRoundName.trim() ||
      s.toLowerCase().includes(nextRoundName.trim().toLowerCase())
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextRoundName.trim()) return;
    if (mode === "Offline" && !venueLocation.trim()) return;
    onSubmit({
      nextRoundName: nextRoundName.trim(),
      mode,
      scheduledDate,
      scheduledTime,
      duration,
      venueLocation: mode === "Offline" ? venueLocation.trim() : undefined,
      instructions: instructions.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Shortlist Candidate – Next Round"
      subtitle={`Move ${targetNames} to the next round and schedule the round details.`}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Next Round Name: plain text input with autocomplete suggestions (NO select dropdown!) */}
          <div className="relative">
            <label className="block font-semibold text-[#0F172A] mb-1.5">
              Next Round Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              list="next-round-suggestions-list"
              value={nextRoundName}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
              onChange={(e) => {
                setNextRoundName(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="e.g., Aptitude Test"
              className="ph-input bg-white"
            />
            <datalist id="next-round-suggestions-list">
              {ROUND_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>

            {showSuggestions && matchingSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[62px] z-30 rounded-xl bg-white border border-[#E2E8F0] shadow-lg p-1.5 space-y-0.5 max-h-40 overflow-y-auto">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Suggestions
                </div>
                {matchingSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setNextRoundName(s);
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#EDF4FF] hover:text-[#1D63ED] font-medium text-slate-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1 mt-1.5">
              {["Aptitude Test", "Technical Interview", "HR Interview"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setNextRoundName(chip)}
                  className="px-2 py-0.5 rounded-md bg-[#EDF4FF] hover:bg-blue-100 text-[#1D63ED] text-[10px] font-semibold"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Mode Radio */}
          <div>
            <label className="block font-semibold text-[#0F172A] mb-2">
              Mode <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-4 pt-1.5">
              {(["Online (Meet)", "Offline"] as const).map((m) => (
                <label
                  key={m}
                  className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#0F172A]"
                >
                  <input
                    type="radio"
                    name="shortlistMode"
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="text-[#1D63ED]"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Venue Location input when Offline is chosen */}
        {mode === "Offline" && (
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1.5">
              Venue / Location <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={venueLocation}
                onChange={(e) => setVenueLocation(e.target.value)}
                placeholder="Enter venue address, auditorium or seminar hall..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
              />
            </div>
          </div>
        )}

        {/* Date, Time, Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-[#0F172A] mb-1.5">
              Date <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1.5">
              Time <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="10:30 AM"
                className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0F172A] mb-1.5">Duration</label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
            >
              <option>30 Minutes</option>
              <option>45 Minutes</option>
              <option>60 Minutes</option>
              <option>90 Minutes</option>
              <option>120 Minutes</option>
            </select>
          </div>
        </div>

        {/* Instructions */}
        <div>
          <label className="block font-semibold text-[#0F172A] mb-1.5">
            Instructions for Candidate (Optional)
          </label>
          <textarea
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Share reporting guidelines, test link info, or documents required..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={onClose}
            className="ph-btn-secondary px-4 py-2 text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="ph-btn-primary px-4 py-2 text-xs"
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            {submitting ? "Scheduling..." : "Shortlist & Schedule"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   Popup 2: Edit Decision - <Candidate Name>
------------------------------------------------------------------- */
export function EditDecisionModal({
  open,
  candidate,
  onClose,
  onUpdateStatus,
  onOpenFullRoundEditor,
  submitting,
}: {
  open: boolean;
  candidate: any;
  onClose: () => void;
  onUpdateStatus: (
    nextStatus: "Shortlisted" | "Interview" | "Selected" | "Rejected" | "Applied",
    roundName?: string
  ) => Promise<void> | void;
  onOpenFullRoundEditor: () => void;
  submitting?: boolean;
}) {
  const [choice, setChoice] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(true);
  const [roundName, setRoundName] = useState("");

  useEffect(() => {
    if (open && candidate) {
      setChoice("");
      setMenuOpen(true);
      setRoundName(candidate.next_round_name || "Aptitude Test");
    }
  }, [open, candidate]);

  const options = [
    {
      key: "Shortlisted",
      label: "Shortlisted (Edit Round)",
      icon: <Check className="w-3.5 h-3.5 text-[#1D63ED]" />,
    },
    {
      key: "Selected",
      label: "Selected",
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />,
    },
    {
      key: "Rejected",
      label: "Rejected",
      icon: <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />,
    },
    {
      key: "Applied",
      label: "Remove Decision (Mark as Applied)",
      icon: <SquarePen className="w-3.5 h-3.5 text-slate-500" />,
    },
  ];

  const selectedLabel =
    options.find((o) => o.key === choice)?.label || "Select New Status";

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!choice) return;
    if (choice === "Shortlisted") {
      onUpdateStatus("Shortlisted", roundName.trim() || undefined);
    } else if (choice === "Selected") {
      onUpdateStatus("Selected");
    } else if (choice === "Rejected") {
      onUpdateStatus("Rejected");
    } else if (choice === "Applied") {
      onUpdateStatus("Applied");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={candidate ? `Edit Decision – ${candidate.full_name}` : "Edit Decision"}
      subtitle="Update the current decision for this candidate."
      maxWidth="max-w-md"
    >
      {candidate && (
        <form onSubmit={handleConfirm} className="space-y-4 text-xs">
          <div>
            <div className="font-semibold text-[#0F172A] mb-1.5">Current Status</div>
            <DecisionStatusBadge
              status={candidate.decision_status}
              roundName={candidate.next_round_name}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#0F172A]">
              Change Status To <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1D63ED] bg-white font-semibold text-[#0F172A] text-xs flex items-center justify-between text-left"
            >
              <span>{selectedLabel}</span>
              <span className="text-slate-400 text-[10px]">{menuOpen ? "▲" : "▼"}</span>
            </button>

            {menuOpen && (
              <div className="rounded-xl border border-[#E2E8F0] divide-y divide-slate-100 overflow-hidden bg-white shadow-sm">
                {options.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setChoice(opt.key);
                      setMenuOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center gap-2 font-medium transition ${
                      choice === opt.key
                        ? "bg-[#EDF4FF] text-[#1D63ED] font-semibold"
                        : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {choice === "Shortlisted" && (
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-[#0F172A]">Round Name</label>
                <button
                  type="button"
                  onClick={onOpenFullRoundEditor}
                  className="text-[11px] font-semibold text-[#1D63ED] hover:underline"
                >
                  Schedule Date &amp; Venue →
                </button>
              </div>
              <input
                type="text"
                list="edit-round-suggestions"
                value={roundName}
                onChange={(e) => setRoundName(e.target.value)}
                placeholder="e.g., Aptitude Test"
                className="ph-input bg-white"
              />
              <datalist id="edit-round-suggestions">
                {ROUND_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              className="ph-btn-secondary px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!choice || submitting}
              className="ph-btn-primary px-4 py-2 text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              {submitting ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------
   Popup 3: Publish Results
------------------------------------------------------------------- */
export function PublishResultsModal({
  open,
  counts,
  onClose,
  onSaveDraft,
  onRequestConfirmPublish,
  savingDraft,
}: {
  open: boolean;
  counts: { shortlisted: number; selected: number; rejected: number; interview: number };
  onClose: () => void;
  onSaveDraft: () => void;
  onRequestConfirmPublish: () => void;
  savingDraft?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Publish Results"
      subtitle="Review the current selection status and publish the results to colleges and students."
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        {/* 4 Summary Tiles matching mockup */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-[#D6E4FF] bg-[#EDF4FF] px-3 py-3 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-lg font-bold text-[#1D63ED]">
              <Users className="w-4 h-4" /> {counts.shortlisted}
            </div>
            <div className="text-[11px] font-medium text-slate-600 mt-0.5">Shortlisted</div>
          </div>

          <div className="rounded-xl border border-[#CBEFD8] bg-[#E7F8EE] px-3 py-3 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-lg font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" /> {counts.selected}
            </div>
            <div className="text-[11px] font-medium text-slate-600 mt-0.5">Selected</div>
          </div>

          <div className="rounded-xl border border-[#FECACA] bg-[#FDECEC] px-3 py-3 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-lg font-bold text-[#B91C1C]">
              <XCircle className="w-4 h-4" /> {counts.rejected}
            </div>
            <div className="text-[11px] font-medium text-slate-600 mt-0.5">Rejected</div>
          </div>

          <div className="rounded-xl border border-[#E2D4FE] bg-[#F3E8FF] px-3 py-3 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-lg font-bold text-[#6D28D9]">
              <Calendar className="w-4 h-4" /> {counts.interview}
            </div>
            <div className="text-[11px] font-medium text-slate-600 mt-0.5">Interview</div>
          </div>
        </div>

        {/* Info Callout */}
        <div className="rounded-xl bg-[#EDF4FF] border border-[#D6E4FF] p-3.5 flex items-start gap-2.5 text-slate-700">
          <Info className="w-4 h-4 text-[#1D63ED] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Note:</strong> Once published, the updated status will be visible to respective
            colleges and students. You can still make changes later and re-publish if needed.
          </p>
        </div>

        {/* Footer Buttons matching mockup */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
          <button
            type="button"
            disabled={savingDraft}
            onClick={onSaveDraft}
            className="ph-btn-secondary px-4 py-2 text-xs"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#1D63ED]" />
            {savingDraft ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            onClick={onRequestConfirmPublish}
            className="ph-btn-primary px-5 py-2 text-xs"
          >
            <Send className="w-3.5 h-3.5" /> Publish Results
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------
   Popup 4: Confirm Publish
------------------------------------------------------------------- */
export function ConfirmPublishModal({
  open,
  onClose,
  onConfirm,
  publishing,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  publishing?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Confirm Publish" maxWidth="max-w-sm">
      <div className="text-center space-y-4 text-xs py-1">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#E8F1FF] text-[#1D63ED] flex items-center justify-center">
          <Send className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-[#0F172A]">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Publish Hiring Decisions?</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Are you sure you want to publish the current shortlist, selection and rejection results to
            colleges and students?
          </p>
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="ph-btn-secondary px-5 py-2 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={onConfirm}
            className="ph-btn-primary px-5 py-2 text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            {publishing ? "Publishing..." : "Yes, Publish"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
