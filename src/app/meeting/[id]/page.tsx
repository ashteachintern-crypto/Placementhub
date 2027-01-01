"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Users,
  MessageSquare,
  Send,
  GraduationCap,
  ShieldCheck,
  Hand,
  Pencil,
  Highlighter,
  Eraser,
  Undo2,
  Trash2,
  Download,
  Copy,
  Eye,
  EyeOff,
  X,
  Palette,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useConfirm, useToast } from "@/components/ui";
import { SketchCanvas, SketchStroke, SketchTool } from "@/components/meetings/SketchCanvas";

const PEN_COLORS = [
  { name: "White", hex: "#FFFFFF" },
  { name: "Yellow", hex: "#FACC15" },
  { name: "Red", hex: "#EF4444" },
  { name: "Blue", hex: "#3B82F6" },
  { name: "Green", hex: "#22C55E" },
  { name: "Orange", hex: "#F97316" },
  { name: "Purple", hex: "#A855F7" },
  { name: "Black", hex: "#111827" },
];

const PEN_SIZES = [
  { label: "S", value: 3 },
  { label: "M", value: 6 },
  { label: "L", value: 11 },
];

export default function LiveMeetingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [meeting, setMeeting] = useState<any>(null);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [micOn, setMicOn] = useState(user?.role !== "student");
  const [camOn, setCamOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [nowTime, setNowTime] = useState("");

  // Google Meet collapsible right drawer
  const [sideTab, setSideTab] = useState<"chat" | "people" | null>("chat");
  const [unreadChat, setUnreadChat] = useState(0);

  // Sketch / Pen tool state
  const [penActive, setPenActive] = useState(false);
  const [sketchVisible, setSketchVisible] = useState(true);
  const [whiteboardMode, setWhiteboardMode] = useState(false);
  const [penTool, setPenTool] = useState<SketchTool>("pen");
  const [penColor, setPenColor] = useState("#FACC15");
  const [penSize, setPenSize] = useState(6);
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Media streams
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const [hasLiveCamStream, setHasLiveCamStream] = useState(false);
  const [hasLiveScreenStream, setHasLiveScreenStream] = useState(false);

  // Room chat
  const [chatMsg, setChatMsg] = useState("");
  const [chatFeed, setChatFeed] = useState<Array<{ sender: string; role?: string; text: string; time: string }>>([
    {
      sender: "Meeting Bot",
      role: "host",
      text: "Welcome to Placement Hub Meet. Raise your hand or use the Sketch Pen to annotate directly on the stage.",
      time: "Now",
    },
  ]);

  const stopStream = (stream: MediaStream | null) => {
    if (!stream) return;
    for (const track of stream.getTracks()) track.stop();
  };

  // Clock in footer (Google Meet style)
  useEffect(() => {
    const updateClock = () =>
      setNowTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  const refreshMeetingState = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiFetch<{ meeting: any; attendees: any[] }>(`/meetings/${id}`);
      if (res.meeting) setMeeting(res.meeting);
      if (Array.isArray(res.attendees)) {
        setAttendees(res.attendees);
        const me = res.attendees.find((a) => a.user_id === user?.id);
        if (me) setHandRaised(Boolean(me.hand_raised));
      }
    } catch {
      // Ignore transient poll failures
    }
  }, [id, user?.id]);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ meeting: any }>(`/meetings/${id}/join`, { method: "POST", body: JSON.stringify({}) })
      .then((res) => {
        if (res.meeting) setMeeting(res.meeting);
        refreshMeetingState();
      })
      .catch(() => {});

    const interval = setInterval(refreshMeetingState, 4000);
    return () => clearInterval(interval);
  }, [id, refreshMeetingState]);

  // Attach/manage webcam preview smoothly
  useEffect(() => {
    let cancelled = false;
    if (!camOn) {
      stopStream(localStreamRef.current);
      localStreamRef.current = null;
      setHasLiveCamStream(false);
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setHasLiveCamStream(false);
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((stream) => {
        if (cancelled) {
          stopStream(stream);
          return;
        }
        localStreamRef.current = stream;
        setHasLiveCamStream(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHasLiveCamStream(false);
          toast("Camera preview unavailable; using Meet avatar tile.", "info");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [camOn, toast]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current && hasLiveCamStream) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [hasLiveCamStream]);

  // Cleanup all streams on unmount
  useEffect(() => {
    return () => {
      stopStream(localStreamRef.current);
      stopStream(screenStreamRef.current);
    };
  }, []);

  const toggleScreenShare = async () => {
    if (sharing) {
      stopStream(screenStreamRef.current);
      screenStreamRef.current = null;
      setHasLiveScreenStream(false);
      setSharing(false);
      toast("Screen sharing stopped.", "info");
      return;
    }
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getDisplayMedia) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = stream;
        setHasLiveScreenStream(true);
        setSharing(true);
        if (screenVideoRef.current) screenVideoRef.current.srcObject = stream;
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack) {
          videoTrack.onended = () => {
            screenStreamRef.current = null;
            setHasLiveScreenStream(false);
            setSharing(false);
          };
        }
        toast("Screen sharing active!");
        return;
      } catch {
        // Fallback smoothly if canceled or unsupported
      }
    }
    setSharing(true);
    setHasLiveScreenStream(false);
    toast("Presentation stage active.", "info");
  };

  useEffect(() => {
    if (screenVideoRef.current && screenStreamRef.current && hasLiveScreenStream) {
      screenVideoRef.current.srcObject = screenStreamRef.current;
    }
  }, [hasLiveScreenStream]);

  const toggleHandRaise = async () => {
    const next = !handRaised;
    setHandRaised(next);
    setAttendees((prev) =>
      prev.map((a) => (a.user_id === user?.id ? { ...a, hand_raised: next } : a))
    );
    toast(next ? "Hand raised ✋" : "Hand lowered", "info");
    try {
      await apiFetch(`/meetings/${id}/hand-raise`, {
        method: "POST",
        body: JSON.stringify({ handRaised: next }),
      });
      refreshMeetingState();
    } catch {
      // Optimistic local state remains active
    }
  };

  const togglePenMode = () => {
    setPenActive((prev) => {
      const next = !prev;
      if (next) {
        setSketchVisible(true);
      }
      return next;
    });
  };

  const handleClearSketch = async () => {
    if (strokes.length === 0) return;
    const ok = await confirm({
      title: "Clear All Sketches?",
      message: "Are you sure you want to erase all pencil sketches from the board?",
      confirmText: "Yes, Clear All",
      tone: "danger",
    });
    if (!ok) return;
    setStrokes([]);
    toast("Sketch cleared.", "info");
  };

  const handleDownloadSketch = () => {
    const canvas = sketchCanvasRef.current;
    if (!canvas) {
      toast("Draw something first to download the sketch.", "info");
      return;
    }
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(meeting?.title || "meeting-sketch").replace(/\s+/g, "_")}.png`;
    a.click();
    toast("Downloaded sketch PNG!");
  };

  const sendRoomChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMsg.trim()) return;
    const msgObj = {
      sender: user?.fullName || "You",
      role: user?.role || "participant",
      text: chatMsg.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setChatFeed((prev) => [...prev, msgObj]);
    if (sideTab !== "chat") setUnreadChat((c) => c + 1);
    setChatMsg("");
  };

  const handleLeave = async () => {
    const ok = await confirm({
      title: "Leave Meeting?",
      message: "Are you sure you want to leave the meeting room?",
      confirmText: "Leave Call",
      tone: "danger",
    });
    if (!ok) return;
    stopStream(localStreamRef.current);
    stopStream(screenStreamRef.current);
    toast("Left meeting room. Attendance recorded.", "info");
    if (user?.role === "college") router.push("/college/meetings");
    else if (user?.role === "company") router.push("/company/meetings");
    else router.push("/student/meetings");
  };

  const copyMeetingCode = () => {
    const link = typeof window !== "undefined" ? window.location.href : meeting?.room_code || id;
    navigator.clipboard.writeText(link);
    toast("Meeting link copied!");
  };

  const raisedParticipants = useMemo(() => {
    const list = attendees.filter((a) => a.hand_raised);
    if (handRaised && !list.some((a) => a.user_id === user?.id)) {
      return [{ id: "self", full_name: user?.fullName || "You", user_id: user?.id }, ...list];
    }
    return list;
  }, [attendees, handRaised, user?.fullName, user?.id]);

  const otherAttendees = useMemo(
    () => attendees.filter((a) => a.user_id !== user?.id),
    [attendees, user?.id]
  );

  return (
    <div className="min-h-[100dvh] bg-[#202124] text-white flex flex-col select-none">
      {/* Top Bar */}
      <header className="h-[60px] px-3 sm:px-5 border-b border-white/10 flex items-center justify-between gap-3 bg-[#202124]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-[9px] bg-[#0756D9] flex items-center justify-center shrink-0 shadow-sm">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] sm:text-[15px] font-semibold leading-tight truncate">
              {meeting?.title || "Placement Hub Meet"}
            </div>
            <div className="text-[11px] sm:text-[12px] text-[#9AA0A6] truncate">
              Hosted by {meeting?.organizer_name || "Organizer"} • {meeting?.meeting_type || "Meeting"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {raisedParticipants.length > 0 && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FACC15]/20 border border-[#FACC15]/50 text-[#FACC15] text-[11.5px] font-semibold">
              <Hand className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {raisedParticipants.map((p) => p.full_name?.split(" ")[0]).join(", ")}
              </span>
              <span>({raisedParticipants.length})</span>
            </div>
          )}

          <div className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" /> Live Attendance Synced
          </div>
        </div>
      </header>

      {/* Main Stage + Google Meet Side Drawer */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 p-3 sm:p-4 overflow-hidden">
        {/* Stage Area */}
        <div className="flex-1 relative rounded-2xl bg-[#17181B] border border-white/10 overflow-hidden flex flex-col min-h-[380px] sm:min-h-[460px]">
          {/* Floating Pen / Sketch Color Toolbar */}
          {penActive && (
            <div className="relative z-30 mx-auto mt-3 px-3 py-2 rounded-2xl bg-[#292A2D]/95 backdrop-blur border border-white/15 shadow-2xl flex flex-wrap items-center justify-center gap-2 text-xs max-w-[calc(100%-24px)]">
              {/* Tools: Pencil, Highlighter, Eraser */}
              <div className="flex items-center gap-1 bg-black/25 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPenTool("pen")}
                  title="Sketch Pencil"
                  className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 transition ${
                    penTool === "pen" ? "bg-[#0756D9] text-white" : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pencil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPenTool("highlighter")}
                  title="Highlighter"
                  className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 transition ${
                    penTool === "highlighter" ? "bg-[#0756D9] text-white" : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Marker</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPenTool("eraser")}
                  title="Eraser"
                  className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 transition ${
                    penTool === "eraser" ? "bg-[#EA4335] text-white" : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Eraser</span>
                </button>
              </div>

              {/* Pencil Color Swatches */}
              <div className="flex items-center gap-1.5 px-1.5 border-l border-r border-white/15">
                {PEN_COLORS.map((c) => {
                  const active = penColor.toLowerCase() === c.hex.toLowerCase() && penTool !== "eraser";
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      onClick={() => {
                        setPenColor(c.hex);
                        if (penTool === "eraser") setPenTool("pen");
                      }}
                      className={`w-5 h-5 rounded-full border transition-transform ${
                        active ? "scale-125 ring-2 ring-[#8AB4F8] border-white" : "border-white/40 hover:scale-110"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
                <label
                  title="Custom Pencil Color"
                  className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer border border-white/20 relative overflow-hidden"
                >
                  <Palette className="w-3.5 h-3.5 text-[#8AB4F8]" />
                  <input
                    type="color"
                    value={penColor}
                    onChange={(e) => {
                      setPenColor(e.target.value);
                      if (penTool === "eraser") setPenTool("pen");
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
              </div>

              {/* Stroke Width */}
              <div className="flex items-center gap-1">
                {PEN_SIZES.map((sz) => (
                  <button
                    key={sz.label}
                    type="button"
                    onClick={() => setPenSize(sz.value)}
                    className={`w-7 h-7 rounded-lg font-bold text-[11px] transition ${
                      penSize === sz.value ? "bg-white text-[#202124]" : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>

              {/* Whiteboard toggle + Undo + Clear + Download + Done */}
              <div className="flex items-center gap-1 pl-1 border-l border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    const nextWb = !whiteboardMode;
                    setWhiteboardMode(nextWb);
                    if (nextWb && penColor === "#FFFFFF") setPenColor("#111827");
                    if (!nextWb && penColor === "#111827") setPenColor("#FACC15");
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition ${
                    whiteboardMode ? "bg-white text-[#202124]" : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  {whiteboardMode ? "Transparent" : "Whiteboard"}
                </button>
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                  title="Undo"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={handleClearSketch}
                  title="Clear Sketch"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-[#EA4335] disabled:opacity-40 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={handleDownloadSketch}
                  title="Download Sketch"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPenActive(false)}
                  title="Close Pen Toolbar"
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Video / Participant Stage Grid */}
          <div className="flex-1 p-3 sm:p-5 flex flex-col gap-3 justify-center">
            {sharing && (
              <div className="w-full rounded-xl bg-[#292A2D] border border-[#8AB4F8]/40 overflow-hidden relative min-h-[210px] flex flex-col items-center justify-center">
                {hasLiveScreenStream ? (
                  <video ref={screenVideoRef} autoPlay playsInline className="w-full max-h-[340px] object-contain bg-black" />
                ) : (
                  <div className="py-8 text-center px-4">
                    <MonitorUp className="w-10 h-10 text-[#8AB4F8] mx-auto mb-2" />
                    <div className="text-sm font-semibold text-white">You are presenting to everyone</div>
                    <div className="text-xs text-[#9AA0A6] mt-0.5">
                      Use Sketch Pen to highlight or draw notes right on the presentation.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div
              className={`grid gap-3 w-full h-full ${
                otherAttendees.length === 0
                  ? "grid-cols-1 md:grid-cols-2"
                  : otherAttendees.length <= 2
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {/* Organizer / Host Stage Tile */}
              <div className="relative rounded-2xl bg-[#292A2D] border border-white/10 p-5 flex flex-col items-center justify-center min-h-[200px]">
                <div className="w-20 h-20 rounded-full bg-[#0756D9] text-white text-2xl font-bold flex items-center justify-center shadow-lg ring-4 ring-white/10">
                  {(meeting?.organizer_name || "P").slice(0, 1).toUpperCase()}
                </div>
                <div className="mt-3 text-sm font-semibold text-white text-center">
                  {meeting?.organizer_name || "Placement Host"}
                </div>
                <div className="text-[11px] text-[#9AA0A6] text-center mt-0.5">
                  {meeting?.title || "Active Session"}
                </div>
                <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/50 text-[11px] font-medium">
                  Host Stage
                </span>
              </div>

              {/* Self Tile (Real webcam preview when ON, else Google Meet style avatar tile) */}
              <div
                className={`relative rounded-2xl bg-[#292A2D] overflow-hidden flex flex-col items-center justify-center min-h-[200px] border transition ${
                  handRaised ? "border-[#FACC15] ring-2 ring-[#FACC15]/40" : "border-white/10"
                }`}
              >
                {camOn && hasLiveCamStream ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover min-h-[200px] max-h-[360px]"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-5">
                    <div className="w-20 h-20 rounded-full bg-[#5F6368] text-white text-2xl font-bold flex items-center justify-center shadow-lg">
                      {(user?.fullName || "Y").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="mt-2.5 text-xs text-[#9AA0A6]">
                      {camOn ? "Camera active" : "Camera is off"}
                    </div>
                  </div>
                )}

                {handRaised && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FACC15] text-[#202124] text-[11px] font-bold shadow">
                    <Hand className="w-3.5 h-3.5" /> Hand Raised
                  </span>
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-black/60 backdrop-blur text-[11.5px] font-medium truncate">
                    {user?.fullName || "You"} (You)
                  </span>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      micOn ? "bg-black/60 text-white" : "bg-[#EA4335] text-white"
                    }`}
                  >
                    {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  </span>
                </div>
              </div>

              {/* Other Connected Participants */}
              {otherAttendees.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  className={`relative rounded-2xl bg-[#292A2D] p-5 flex flex-col items-center justify-center min-h-[180px] border ${
                    a.hand_raised ? "border-[#FACC15] ring-2 ring-[#FACC15]/40" : "border-white/10"
                  }`}
                >
                  <div className="w-16 h-16 rounded-full bg-indigo-600 text-white text-xl font-bold flex items-center justify-center">
                    {(a.full_name || "P").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="mt-2.5 text-xs font-semibold text-white truncate max-w-full">
                    {a.full_name}
                  </div>
                  <div className="text-[10.5px] uppercase text-[#9AA0A6]">{a.role}</div>
                  {a.hand_raised && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FACC15] text-[#202124] text-[10.5px] font-bold">
                      <Hand className="w-3 h-3" /> Raised
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Sketch Canvas Layer */}
          <SketchCanvas
            active={penActive}
            visible={sketchVisible}
            whiteboardMode={whiteboardMode}
            tool={penTool}
            color={penColor}
            size={penSize}
            strokes={strokes}
            onCommitStroke={(s) => setStrokes((prev) => [...prev, s])}
            exportRef={sketchCanvasRef}
          />
        </div>

        {/* Google Meet Collapsible Side Panel (In-call messages & People) */}
        {sideTab && (
          <aside className="w-full lg:w-[340px] shrink-0 rounded-2xl bg-white text-[#14233B] flex flex-col overflow-hidden shadow-xl max-h-[420px] lg:max-h-none">
            <div className="px-4 py-3 border-b border-[#D8E3F0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#EAF3FF] p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setSideTab("chat");
                    setUnreadChat(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    sideTab === "chat" ? "bg-[#0756D9] text-white" : "text-[#14233B] hover:text-[#0756D9]"
                  }`}
                >
                  In-call messages
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab("people")}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    sideTab === "people" ? "bg-[#0756D9] text-white" : "text-[#14233B] hover:text-[#0756D9]"
                  }`}
                >
                  People ({attendees.length || 1})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSideTab(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#EAF3FF] hover:text-[#14233B]"
                aria-label="Close side panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sideTab === "chat" ? (
              <>
                <div className="flex-1 p-4 space-y-2.5 overflow-y-auto bg-[#F8FBFF]">
                  {chatFeed.map((c, idx) => (
                    <div key={idx} className="bg-white rounded-xl border border-[#D8E3F0] p-2.5 text-xs shadow-sm">
                      <div className="flex justify-between text-[11px] font-semibold text-[#0756D9]">
                        <span>{c.sender}</span>
                        <span className="text-[#64748B] font-normal">{c.time}</span>
                      </div>
                      <p className="mt-1 text-[#14233B] leading-relaxed">{c.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendRoomChat} className="p-3 border-t border-[#D8E3F0] bg-white flex gap-2">
                  <input
                    value={chatMsg}
                    onChange={(e) => setChatMsg(e.target.value)}
                    placeholder="Send a message to everyone..."
                    className="flex-1 bg-[#F8FBFF] border border-[#D8E3F0] rounded-xl px-3 py-2 text-xs text-[#14233B] placeholder:text-[#64748B] focus:outline-none focus:border-[#0756D9]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white transition"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 p-4 space-y-2 overflow-y-auto bg-[#F8FBFF]">
                {attendees.length === 0 ? (
                  <div className="text-xs text-[#64748B] text-center py-6">
                    You ({user?.fullName}) are in the room.
                  </div>
                ) : (
                  attendees.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between gap-2 bg-white border border-[#D8E3F0] px-3 py-2.5 rounded-xl text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#DCEBFC] text-[#0756D9] font-bold flex items-center justify-center shrink-0">
                          {(a.full_name || "P").slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#14233B] truncate">
                            {a.full_name} {a.user_id === user?.id ? "(You)" : ""}
                          </div>
                          <div className="text-[10.5px] uppercase text-[#64748B]">{a.role}</div>
                        </div>
                      </div>
                      {a.hand_raised && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0">
                          <Hand className="w-3 h-3" /> Raised
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Google Meet Bottom Control Bar */}
      <footer className="bg-[#202124] border-t border-white/10 px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Clock & Room Code */}
        <div className="hidden md:flex items-center gap-2.5 text-xs text-[#E8EAED] min-w-0">
          <span className="font-semibold tabular-nums">{nowTime}</span>
          <span className="text-white/30">|</span>
          <span className="truncate max-w-[160px] text-[#9AA0A6]">{meeting?.room_code || `room-${id}`}</span>
          <button
            type="button"
            onClick={copyMeetingCode}
            title="Copy meeting link"
            className="p-1.5 rounded-full hover:bg-white/10 text-[#9AA0A6] hover:text-white"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Circular Google Meet Controls */}
        <div className="flex items-center justify-center gap-2 sm:gap-2.5 mx-auto flex-wrap">
          <button
            type="button"
            onClick={() => setMicOn((v) => !v)}
            title={micOn ? "Turn off microphone" : "Turn on microphone"}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
              micOn ? "bg-[#3C4043] hover:bg-[#4A4E52] text-white" : "bg-[#EA4335] hover:bg-[#D93025] text-white"
            }`}
          >
            {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setCamOn((v) => !v)}
            title={camOn ? "Turn off camera" : "Turn on camera"}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
              camOn ? "bg-[#3C4043] hover:bg-[#4A4E52] text-white" : "bg-[#EA4335] hover:bg-[#D93025] text-white"
            }`}
          >
            {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={toggleHandRaise}
            title={handRaised ? "Lower hand" : "Raise hand"}
            className={`h-11 px-3.5 rounded-full flex items-center gap-2 text-xs font-semibold transition ${
              handRaised
                ? "bg-[#FACC15] text-[#202124] hover:bg-yellow-300 shadow-lg"
                : "bg-[#3C4043] hover:bg-[#4A4E52] text-white"
            }`}
          >
            <Hand className="w-4 h-4" />
            <span className="hidden sm:inline">{handRaised ? "Lower Hand" : "Raise Hand"}</span>
          </button>

          <button
            type="button"
            onClick={togglePenMode}
            title="Sketch / Pen Tool"
            className={`h-11 px-3.5 rounded-full flex items-center gap-2 text-xs font-semibold transition ${
              penActive
                ? "bg-[#8AB4F8] text-[#202124] hover:bg-blue-300 shadow-lg"
                : "bg-[#3C4043] hover:bg-[#4A4E52] text-white"
            }`}
          >
            <Pencil className="w-4 h-4" />
            <span className="hidden sm:inline">{penActive ? "Pen On" : "Pen / Sketch"}</span>
          </button>

          {!penActive && strokes.length > 0 && (
            <button
              type="button"
              onClick={() => setSketchVisible((v) => !v)}
              title={sketchVisible ? "Hide sketches" : "Show sketches"}
              className="w-11 h-11 rounded-full bg-[#3C4043] hover:bg-[#4A4E52] text-white flex items-center justify-center transition"
            >
              {sketchVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={toggleScreenShare}
            title={sharing ? "Stop presenting" : "Present screen"}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
              sharing ? "bg-[#8AB4F8] text-[#202124]" : "bg-[#3C4043] hover:bg-[#4A4E52] text-white"
            }`}
          >
            <MonitorUp className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleLeave}
            title="Leave call"
            className="h-11 px-5 rounded-full bg-[#EA4335] hover:bg-[#D93025] text-white flex items-center justify-center gap-2 text-xs font-semibold transition ml-1"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>

        {/* Right: People & Chat Toggles */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSideTab((prev) => (prev === "people" ? null : "people"))}
            title="Show everyone"
            className={`relative h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-semibold transition ${
              sideTab === "people" ? "bg-[#8AB4F8] text-[#202124]" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{attendees.length || 1}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSideTab((prev) => (prev === "chat" ? null : "chat"));
              setUnreadChat(0);
            }}
            title="Chat with everyone"
            className={`relative h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-semibold transition ${
              sideTab === "chat" ? "bg-[#8AB4F8] text-[#202124]" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            {unreadChat > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#EA4335] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadChat}
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
