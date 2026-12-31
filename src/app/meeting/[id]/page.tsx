"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export default function LiveMeetingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [meeting, setMeeting] = useState<any>(null);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [micOn, setMicOn] = useState(user?.role !== "student");
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [chatFeed, setChatFeed] = useState<Array<{ sender: string; text: string; time: string }>>([
    { sender: "Host Moderator", text: "Welcome to the Placement Hub built-in meeting room! Use this chat to ask questions.", time: "Now" },
  ]);

  useEffect(() => {
    if (!id) return;
    apiFetch(`/meetings/${id}/join`, { method: "POST", body: JSON.stringify({}) })
      .then((res) => {
        setMeeting(res.meeting);
      })
      .catch(() => {});

    apiFetch(`/meetings/${id}`)
      .then((res) => {
        setMeeting(res.meeting);
        setAttendees(res.attendees || []);
      })
      .catch(() => {});
  }, [id]);

  const sendRoomChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMsg.trim()) return;
    setChatFeed((prev) => [
      ...prev,
      {
        sender: user?.fullName || "Participant",
        text: chatMsg.trim(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setChatMsg("");
  };

  const handleLeave = () => {
    toast("Left meeting room. Attendance recorded.", "info");
    if (user?.role === "college") router.push("/college/meetings");
    else if (user?.role === "company") router.push("/company/meetings");
    else router.push("/student/meetings");
  };

  return (
    <div className="min-h-screen bg-[#082F63] text-white flex flex-col">
      {/* Top Bar */}
      <header className="h-[70px] px-5 border-b border-white/10 flex items-center justify-between bg-[#082F63]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[#0756D9] flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[14px] font-semibold leading-tight">{meeting?.title || "Placement Hub Meeting"}</div>
            <div className="text-[12px] text-[#DCEBFC]/80">
              Hosted by {meeting?.organizer_name || "Organizer"} • Room {meeting?.room_code || id}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[12px] font-medium text-emerald-300 bg-[#16A34A]/20 px-3 py-1 rounded-full border border-[#16A34A]/40">
          <ShieldCheck className="w-3.5 h-3.5" /> Live Attendance Synced
        </div>
      </header>

      {/* Main Stage + Right Sidebar */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <div className="lg:col-span-9 flex flex-col gap-4">
          <div className="flex-1 rounded-[14px] bg-[#0D3B78]/60 border border-white/15 p-6 flex flex-col items-center justify-center relative min-h-[380px]">
            <div className="w-24 h-24 rounded-full bg-[#0756D9] flex items-center justify-center text-3xl font-bold shadow-lg">
              {(meeting?.organizer_name || "P").slice(0, 1)}
            </div>
            <h2 className="text-xl font-bold mt-4">{meeting?.title || "Session Active"}</h2>
            <p className="text-sm text-blue-200/80 mt-1 max-w-lg text-center">
              {meeting?.description || "Connected to the Placement Hub built-in meeting stream."}
            </p>
            {sharing && (
              <div className="mt-4 px-4 py-1.5 rounded-full bg-[#0756D9]/30 border border-blue-400 text-xs text-blue-200">
                Screen Sharing Active
              </div>
            )}

            <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur px-3 py-1.5 rounded-lg text-xs">
              You: {user?.fullName || "Participant"} ({camOn ? "Camera On" : "Camera Off"} • {micOn ? "Mic On" : "Muted"})
            </div>
          </div>

          {/* Controls */}
          <div className="min-h-[64px] py-3 rounded-[14px] bg-[#0D3B78]/60 border border-white/15 px-6 flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={() => setMicOn((v) => !v)}
              className={`px-4 py-2.5 rounded-[10px] text-[13px] font-semibold flex items-center gap-2 transition ${
                micOn ? "bg-white/10 hover:bg-white/20" : "bg-[#DC2626] hover:bg-[#B91C1C]"
              }`}
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              {micOn ? "Mute" : "Unmute"}
            </button>
            <button
              onClick={() => setCamOn((v) => !v)}
              className={`px-4 py-2.5 rounded-[10px] text-[13px] font-semibold flex items-center gap-2 transition ${
                camOn ? "bg-white/10 hover:bg-white/20" : "bg-[#DC2626] hover:bg-[#B91C1C]"
              }`}
            >
              {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              {camOn ? "Stop Video" : "Start Video"}
            </button>
            <button
              onClick={() => setSharing((v) => !v)}
              className={`px-4 py-2.5 rounded-[10px] text-[13px] font-semibold flex items-center gap-2 transition ${
                sharing ? "bg-[#0756D9]" : "bg-white/10 hover:bg-white/20"
              }`}
            >
              <MonitorUp className="w-4 h-4" />
              {sharing ? "Stop Share" : "Share Screen"}
            </button>
            <button
              onClick={handleLeave}
              className="px-5 py-2.5 rounded-[10px] bg-[#DC2626] hover:bg-[#B91C1C] text-[13px] font-semibold flex items-center gap-2"
            >
              <PhoneOff className="w-4 h-4" /> Leave Meeting
            </button>
          </div>
        </div>

        {/* Right Chat & Participants */}
        <div className="lg:col-span-3 rounded-[14px] bg-[#0D3B78]/60 border border-white/15 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
              <Users className="w-4 h-4" /> Joined Participants ({attendees.length || 1})
            </div>
            <div className="mt-2.5 space-y-1.5 max-h-32 overflow-y-auto">
              {attendees.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs bg-white/5 px-2.5 py-1.5 rounded-lg">
                  <span className="truncate">{a.full_name}</span>
                  <span className="text-[10px] uppercase text-blue-300">{a.role}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
            <MessageSquare className="w-4 h-4" /> Meeting Chat
          </div>
          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[300px]">
            {chatFeed.map((c, idx) => (
              <div key={idx} className="bg-white/5 rounded-xl p-2.5 text-xs">
                <div className="flex justify-between text-[10px] text-blue-300 font-semibold">
                  <span>{c.sender}</span>
                  <span>{c.time}</span>
                </div>
                <p className="mt-1 text-slate-100">{c.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendRoomChat} className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={chatMsg}
              onChange={(e) => setChatMsg(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-blue-200/60 focus:outline-none"
            />
            <button type="submit" className="p-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA]">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
