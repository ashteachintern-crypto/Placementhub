"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MessageSquare,
  Search,
  Plus,
  Users,
  Video,
  Phone,
  PhoneIncoming,
  PhoneOff,
  PhoneCall,
  Info,
  Send,
  Paperclip,
  Download,
  CheckCheck,
  Pin,
  BellOff,
  Ban,
  Trash2,
  CheckCircle2,
  XCircle,
  FileText,
  X,
  ArrowLeft,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth, UserRole } from "@/lib/auth-context";
import { Modal, StatusBadge, CollegeGateCard, useConfirm, useToast } from "@/components/ui";
import { ActiveMessengerCall, CallOverlay } from "./CallOverlay";

export function MessengerWorkspace({ role }: { role: UserRole }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [loaded, setLoaded] = useState(false);
  const [connected, setConnected] = useState(true);
  const [latestJoinRequest, setLatestJoinRequest] = useState<any>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [tab, setTab] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [mobilePane, setMobilePane] = useState<"list" | "chat" | "info">("list");
  const feedRef = useRef<HTMLDivElement | null>(null);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newGroupMode, setNewGroupMode] = useState(false);
  const [contacts, setContacts] = useState<any[]>([]);
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>([]);
  const [groupTitle, setGroupTitle] = useState("");

  const [activeCall, setActiveCall] = useState<ActiveMessengerCall | null>(null);
  const [callMinimized, setCallMinimized] = useState(false);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [startingCall, setStartingCall] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const res = await apiFetch<{
        connected?: boolean;
        latestJoinRequest?: any;
        conversations: any[];
      }>("/messenger/conversations");
      setConnected(res.connected !== false);
      setLatestJoinRequest(res.latestJoinRequest || null);
      const list = res.conversations || [];
      setConversations(list);
      const paramConvId =
        typeof window !== "undefined"
          ? Number(new URLSearchParams(window.location.search).get("conversationId"))
          : 0;
      const visible = list.filter((c) => {
        if (role === "college") return c.peer_role === "company" || c.peer_role === "student" || c.is_group;
        return true;
      });
      setActiveId((prev) => {
        if (paramConvId && list.some((c) => c.id === paramConvId)) return paramConvId;
        return prev || visible[0]?.id || list[0]?.id || null;
      });
      if (paramConvId && list.some((c) => c.id === paramConvId)) {
        setMobilePane("chat");
      }
    } catch (err: any) {
      toast(err.message || "Failed to load conversations", "error");
    } finally {
      setLoaded(true);
    }
  }, [role, toast]);

  const loadMessages = useCallback(
    async (convId: number) => {
      try {
        const res = await apiFetch<{ messages: any[] }>(`/messenger/conversations/${convId}/messages`);
        setMessages(res.messages || []);
      } catch (err: any) {
        toast(err.message || "Failed to load messages", "error");
      }
    },
    [toast]
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId, loadMessages]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, activeId, mobilePane]);

  const openConversation = (convId: number) => {
    setActiveId(convId);
    setMobilePane("chat");
  };

  // Poll for incoming Voice / Video calls
  useEffect(() => {
    if (!user || !connected) return;
    let alive = true;
    const checkIncoming = async () => {
      try {
        const res = await apiFetch<{ incomingCall: any }>("/messenger/calls/incoming");
        if (!alive) return;
        const inc = res.incomingCall;
        if (inc && inc.id !== activeCall?.id) {
          setIncomingCall(inc);
        } else if (!inc) {
          setIncomingCall(null);
        }
      } catch {}
    };
    checkIncoming();
    const timer = window.setInterval(checkIncoming, 3000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [user, connected, activeCall?.id]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (tab === "Companies" && c.peer_role !== "company" && !c.is_group) return false;
      if (tab === "Colleges" && c.peer_role !== "college") return false;
      if (tab === "Students" && c.peer_role !== "student") return false;
      if (tab === "Team" && !c.is_group) return false;
      if (search && !String(c.display_name || c.title || "").toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [conversations, tab, search]);

  useEffect(() => {
    if (filteredConversations.length > 0 && !filteredConversations.some((c) => c.id === activeId)) {
      setActiveId(filteredConversations[0].id);
    }
  }, [filteredConversations, activeId]);

  const activeConv = conversations.find((c) => c.id === activeId) || null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    try {
      await apiFetch(`/messenger/conversations/${activeId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: draft.trim() }),
      });
      setDraft("");
      await loadMessages(activeId);
      await loadConversations();
    } catch (err: any) {
      toast(err.message || "Failed to send message", "error");
    }
  };

  const handleAttachSample = async () => {
    if (!activeId) return;
    const fileName = `Placement_Schedule_${new Date().toISOString().slice(0, 10)}.pdf`;
    try {
      await apiFetch(`/messenger/conversations/${activeId}/messages`, {
        method: "POST",
        body: JSON.stringify({
          content: "Shared document attachment",
          attachmentName: fileName,
          attachmentSize: "420 KB",
        }),
      });
      toast("Attachment shared in conversation!");
      await loadMessages(activeId);
    } catch (err: any) {
      toast(err.message || "Failed to send attachment", "error");
    }
  };

  // Accept or Reject Placement Request directly from Messenger!
  const handlePlacementRequestDecision = async (requestId: number, action: "Accept" | "Reject") => {
    const ok = await confirm({
      title: action === "Accept" ? "Accept Placement Request?" : "Reject Placement Request?",
      message:
        action === "Accept"
          ? "Are you sure you want to accept this company's placement request?"
          : "Are you sure you want to reject this company's placement request?",
      confirmText: action === "Accept" ? "Yes, Accept" : "Yes, Reject",
      tone: action === "Accept" ? "primary" : "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/messenger/requests/${requestId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action, conversationId: activeId }),
      });
      toast(`Placement request ${action === "Accept" ? "accepted" : "rejected"}!`);
      if (activeId) await loadMessages(activeId);
      await loadConversations();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  // Accept or Reject Student Join Request directly from Messenger!
  const handleStudentJoinDecision = async (joinReqId: number, action: "Accept" | "Reject") => {
    const ok = await confirm({
      title: action === "Accept" ? "Accept Student Join Request?" : "Reject Student Join Request?",
      message:
        action === "Accept"
          ? "Are you sure you want to accept this student into your college?"
          : "Are you sure you want to reject this student's join request?",
      confirmText: action === "Accept" ? "Yes, Accept" : "Yes, Reject",
      tone: action === "Accept" ? "primary" : "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/college/student-requests/${joinReqId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      toast(`Student join request ${action === "Accept" ? "accepted" : "rejected"}!`);
      if (activeId) await loadMessages(activeId);
      await loadConversations();
    } catch (err: any) {
      toast(err.message || "Action failed", "error");
    }
  };

  const updatePref = async (prefs: Record<string, any>) => {
    if (!activeId) return;
    if (prefs.clearChat) {
      const ok = await confirm({
        title: "Clear Chat Messages?",
        message: "Are you sure you want to clear all messages from your chat view?",
        confirmText: "Yes, Clear Chat",
        tone: "danger",
      });
      if (!ok) return;
    } else if (typeof prefs.isBlocked === "boolean") {
      const ok = await confirm({
        title: prefs.isBlocked ? "Block Contact?" : "Unblock Contact?",
        message: prefs.isBlocked
          ? "Are you sure you want to block this contact in Messenger?"
          : "Are you sure you want to unblock this contact?",
        confirmText: prefs.isBlocked ? "Yes, Block" : "Yes, Unblock",
        tone: prefs.isBlocked ? "danger" : "primary",
      });
      if (!ok) return;
    }
    try {
      await apiFetch(`/messenger/conversations/${activeId}/preferences`, {
        method: "PATCH",
        body: JSON.stringify(prefs),
      });
      toast("Conversation updated");
      await loadConversations();
      if (prefs.clearChat) await loadMessages(activeId);
    } catch (err: any) {
      toast(err.message || "Failed to update conversation", "error");
    }
  };

  const openNewChatModal = async (group: boolean) => {
    setNewGroupMode(group);
    setSelectedContactIds([]);
    setGroupTitle("");
    setNewChatOpen(true);
    try {
      const res = await apiFetch<{ contacts: any[] }>("/messenger/contacts");
      setContacts(res.contacts || []);
    } catch {}
  };

  const createConversation = async () => {
    try {
      const res = await apiFetch<{ conversationId: number }>("/messenger/conversations", {
        method: "POST",
        body: JSON.stringify({
          participantUserIds: selectedContactIds,
          isGroup: newGroupMode,
          title: newGroupMode ? groupTitle || "Placement Group" : undefined,
        }),
      });
      setNewChatOpen(false);
      await loadConversations();
      setActiveId(res.conversationId);
      setMobilePane("chat");
    } catch (err: any) {
      toast(err.message || "Failed to start chat", "error");
    }
  };

  const startCall = async (callType: "video" | "voice") => {
    if (!activeId || !activeConv) return;
    if (activeConv.is_blocked) {
      toast("Unblock this conversation to start a call.", "error");
      return;
    }
    if (activeCall) {
      setCallMinimized(false);
      toast("You already have an active call open.", "info");
      return;
    }
    setStartingCall(true);
    try {
      const res = await apiFetch<{ call: any }>(`/messenger/conversations/${activeId}/calls`, {
        method: "POST",
        body: JSON.stringify({ callType }),
      });
      setActiveCall({
        id: res.call.id,
        conversationId: activeId,
        callType,
        status: res.call.status,
        peerName: activeConv.display_name || activeConv.title || "Contact",
        peerRole: activeConv.peer_role || "participant",
        isCaller: true,
      });
      setCallMinimized(false);
      await loadMessages(activeId);
      await loadConversations();
    } catch (err: any) {
      toast(err.message || `Failed to start ${callType} call`, "error");
    } finally {
      setStartingCall(false);
    }
  };

  const acceptIncomingCall = (inc: any) => {
    setIncomingCall(null);
    setActiveId(inc.conversation_id);
    setMobilePane("chat");
    setActiveCall({
      id: inc.id,
      conversationId: inc.conversation_id,
      callType: inc.call_type === "voice" ? "voice" : "video",
      status: inc.status,
      peerName: inc.caller_name || "Incoming Caller",
      peerRole: inc.caller_role || "participant",
      isCaller: false,
    });
    setCallMinimized(false);
  };

  const declineIncomingCall = async (inc: any) => {
    setIncomingCall(null);
    try {
      await apiFetch(`/messenger/calls/${inc.id}/end`, {
        method: "POST",
        body: JSON.stringify({ status: "declined" }),
      });
      if (activeId === inc.conversation_id) {
        await loadMessages(inc.conversation_id);
      }
      await loadConversations();
    } catch {}
  };

  const joinCallFromMessage = (cs: any) => {
    if (!activeConv || activeCall) return;
    setActiveCall({
      id: cs.id,
      conversationId: activeConv.id,
      callType: cs.callType === "voice" ? "voice" : "video",
      status: cs.status,
      peerName: activeConv.display_name || activeConv.title || "Contact",
      peerRole: activeConv.peer_role || "participant",
      isCaller: cs.callerUserId === user?.id,
    });
    setCallMinimized(false);
  };

  const panelTitle = role === "student" ? "Messages" : "Messenger";
  const breadcrumb =
    role === "college"
      ? "College Panel / Messenger"
      : role === "company"
      ? "Company Panel / Messenger"
      : "Student Panel / Messages";

  return (
    <div className="space-y-4">
      <div>
        <div className="ph-breadcrumb">{breadcrumb}</div>
        <div className="flex items-center gap-2.5 mt-1">
          <MessageSquare className="w-6 h-6 text-[#0756D9]" />
          <h1 className="ph-page-title">{panelTitle}</h1>
        </div>
        <p className="text-[14px] text-[#64748B] mt-1">
          {role === "college"
            ? "Communicate with companies and students, and accept or reject requests right from Messenger."
            : role === "company"
            ? "Communicate with colleges, students and your hiring team in one place."
            : "Communicate with your college's Placement Management Department and hiring companies."}
        </p>
      </div>

      {role === "student" && loaded && !connected ? (
        <CollegeGateCard latestJoinRequest={latestJoinRequest} featureLabel="direct messaging with your college admin" />
      ) : (
        <>
          {/* Incoming Ringing Call Alert */}
          {incomingCall && (!activeCall || activeCall.id !== incomingCall.id) && (
            <div className="rounded-[14px] bg-[#082F63] text-white p-4 shadow-md flex flex-wrap items-center justify-between gap-4 border border-[#0756D9]/40">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex items-center justify-center animate-pulse">
                  {incomingCall.call_type === "video" ? (
                    <Video className="w-5 h-5" />
                  ) : (
                    <PhoneIncoming className="w-5 h-5" />
                  )}
                </span>
                <div>
                  <div className="text-sm font-bold">
                    Incoming {incomingCall.call_type === "video" ? "Video Call" : "Voice Call"} — {incomingCall.caller_name}
                  </div>
                  <div className="text-xs text-blue-100 capitalize">
                    {incomingCall.caller_role || "Participant"} is calling you in Messenger
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => acceptIncomingCall(incomingCall)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                >
                  {incomingCall.call_type === "video" ? <Video className="w-4 h-4" /> : <PhoneIncoming className="w-4 h-4" />}
                  Accept Call
                </button>
                <button
                  type="button"
                  onClick={() => declineIncomingCall(incomingCall)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <PhoneOff className="w-4 h-4" /> Decline
                </button>
              </div>
            </div>
          )}

          {/* WhatsApp-Style Responsive Container (Preserves Placement Hub Colors) */}
      <div className="ph-card overflow-hidden flex flex-col lg:flex-row h-[calc(100dvh-195px)] min-h-[500px] lg:h-[calc(100dvh-205px)] lg:min-h-[560px] lg:max-h-[760px]">
        {/* Left Conversation List (Shown on desktop always, on mobile only in "list" pane) */}
        <div
          className={`${
            mobilePane === "list" ? "flex flex-1" : "hidden"
          } lg:flex lg:flex-none lg:w-[320px] xl:w-[350px] lg:border-r border-[#D8E3F0] flex-col bg-white min-h-0`}
        >
          <div className="p-3 sm:p-3.5 border-b border-[#D8E3F0] space-y-2.5 shrink-0">
            {role === "college" && (
              <div className="grid grid-cols-3 gap-1.5">
                {["All", "Companies", "Students"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`py-1.5 sm:py-2 rounded-[8px] text-[12px] font-semibold border transition ${
                      tab === t ? "bg-[#0756D9] text-white border-[#0756D9]" : "bg-[#EAF3FF]/50 text-[#14233B] border-[#D8E3F0]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {role === "company" && (
              <div className="flex flex-wrap gap-1.5">
                {["All", "Colleges", "Students", "Team"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-[8px] text-[12px] font-semibold transition ${
                      tab === t ? "bg-[#0756D9] text-white" : "bg-[#EAF3FF] text-[#14233B] hover:text-[#0756D9]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 rounded-full bg-[#F8FBFF] border border-[#D8E3F0] text-xs focus:outline-none focus:border-[#0756D9]"
              />
            </div>

            {role !== "student" && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => openNewChatModal(false)}
                  className="py-1.5 rounded-lg border border-[#BFD7F8] text-[#0756D9] hover:bg-[#DCEBFC]/60 text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Message
                </button>
                <button
                  onClick={() => openNewChatModal(true)}
                  className="py-1.5 rounded-lg border border-[#D8E3F0] text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" /> New Group
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#D8E3F0]/60">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No conversations found.
              </div>
            ) : (
              filteredConversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => openConversation(c.id)}
                  className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-[#EAF3FF]/60 transition ${
                    activeId === c.id ? "lg:bg-[#DCEBFC]/60" : ""
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-[#082F63] text-white font-bold text-sm flex items-center justify-center shrink-0 relative">
                    {(c.display_name || c.title || "C").slice(0, 1).toUpperCase()}
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#16A34A] ring-2 ring-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#14233B] truncate">
                        {c.display_name || c.title}
                      </span>
                      {c.last_message_at && (
                        <span className="text-[11px] text-[#64748B] shrink-0">
                          {new Date(c.last_message_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[12px] text-[#64748B] truncate">
                        {c.last_message || "No messages yet"}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {c.is_pinned && <Pin className="w-3 h-3 text-[#64748B]" />}
                        {c.unread_count > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0756D9] text-white text-[10px] font-bold flex items-center justify-center">
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Center Message Thread (Shown on desktop always, on mobile only in "chat" pane) */}
        <div
          className={`${
            mobilePane === "chat" ? "flex flex-1" : "hidden"
          } lg:flex lg:flex-1 min-w-0 flex-col bg-[#F5F9FF] min-h-0`}
        >
          {activeConv ? (
            <>
              {/* WhatsApp-Style Sticky Chat Header */}
              <div className="h-16 px-3 sm:px-5 bg-white border-b border-[#D8E3F0] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobilePane("list")}
                    aria-label="Back to chats"
                    className="lg:hidden p-1.5 -ml-1 rounded-full text-[#14233B] hover:bg-[#EAF3FF] shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined" && window.innerWidth < 1024) {
                        setMobilePane("info");
                      } else {
                        setShowInfo((v) => !v);
                      }
                    }}
                    className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#082F63] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {(activeConv.display_name || activeConv.title || "C").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#14233B] truncate">
                        {activeConv.display_name || activeConv.title}
                      </div>
                      <div className="text-[12px] text-[#16A34A] font-medium capitalize truncate">
                        {activeConv.peer_role || "Group"} • Online
                      </div>
                    </div>
                  </button>
                </div>
                <div className="flex items-center gap-1 sm:gap-1.5 text-[#64748B] shrink-0">
                  <button
                    type="button"
                    disabled={startingCall}
                    onClick={() => startCall("video")}
                    title="Start Video Call"
                    className={`p-2 rounded-[8px] transition ${
                      activeCall?.callType === "video" && activeCall.conversationId === activeConv.id
                        ? "bg-[#0756D9] text-white"
                        : "hover:bg-[#DCEBFC] hover:text-[#0756D9]"
                    }`}
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={startingCall}
                    onClick={() => startCall("voice")}
                    title="Start Voice Call"
                    className={`p-2 rounded-[8px] transition ${
                      activeCall?.callType === "voice" && activeCall.conversationId === activeConv.id
                        ? "bg-[#16A34A] text-white"
                        : "hover:bg-emerald-50 hover:text-[#16A34A]"
                    }`}
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined" && window.innerWidth < 1024) {
                        setMobilePane((p) => (p === "info" ? "chat" : "info"));
                      } else {
                        setShowInfo((v) => !v);
                      }
                    }}
                    title="Conversation Info"
                    className={`p-2 rounded-[8px] ${showInfo ? "lg:bg-[#DCEBFC] lg:text-[#0756D9]" : "hover:bg-[#EAF3FF]"}`}
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Active Video / Voice Call Stage inside Messenger */}
              {activeCall && (
                <CallOverlay
                  call={activeCall}
                  minimized={callMinimized}
                  onToggleMinimize={() => setCallMinimized((v) => !v)}
                  onClose={() => {
                    const closedConv = activeCall.conversationId;
                    setActiveCall(null);
                    setCallMinimized(false);
                    if (activeId === closedConv) loadMessages(closedConv);
                    loadConversations();
                  }}
                />
              )}

              {/* Scrollable Messages Feed */}
              <div ref={feedRef} className="flex-1 p-3.5 sm:p-5 space-y-3 overflow-y-auto min-h-0">
                {messages.map((m, mIdx) => {
                  const isMine = m.sender_user_id === user?.id;
                  const msgDay = new Date(m.created_at).toDateString();
                  const prevDay = mIdx > 0 ? new Date(messages[mIdx - 1].created_at).toDateString() : "";
                  const showDateDivider = msgDay !== prevDay;
                  const todayStr = new Date().toDateString();
                  const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
                  const dateLabel =
                    msgDay === todayStr
                      ? "Today"
                      : msgDay === yesterdayStr
                      ? "Yesterday"
                      : new Date(m.created_at).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        });

                  const renderDateDivider = showDateDivider ? (
                    <div className="flex justify-center my-1">
                      <span className="px-3 py-0.5 rounded-full bg-white border border-[#D8E3F0] text-[11px] font-semibold text-[#64748B] shadow-sm">
                        {dateLabel}
                      </span>
                    </div>
                  ) : null;

                  /* Special Placement Request Card inside Messenger */
                  if (m.message_type === "placement_request" && m.placement_request) {
                    const pr = m.placement_request;
                    return (
                      <React.Fragment key={m.id}>
                        {renderDateDivider}
                        <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className="max-w-md w-full bg-white rounded-2xl border border-[#BFD7F8] shadow-sm overflow-hidden">
                            <div className="px-4 py-2.5 bg-[#DCEBFC]/55 border-b border-blue-100 flex items-center justify-between">
                              <span className="text-xs font-bold text-blue-800">Company Placement Request</span>
                              <StatusBadge status={pr.status} />
                            </div>
                            <div className="p-4 text-xs space-y-1.5 text-slate-700">
                              <div className="font-bold text-sm text-[#14233B]">{pr.jobTitle}</div>
                              <div><strong>Company:</strong> {pr.companyName}</div>
                              <div><strong>Package (CTC):</strong> {pr.packageCtc} • <strong>Openings:</strong> {pr.numOpenings}</div>
                              <div><strong>Hiring Mode:</strong> {pr.hiringMode} • <strong>Min CGPA:</strong> {pr.minCgpa}</div>
                              {Array.isArray(pr.eligibleBranches) && (
                                <div><strong>Branches:</strong> {pr.eligibleBranches.join(", ")}</div>
                              )}
                              {pr.jobDescription && (
                                <div className="mt-1.5 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#D8E3F0] text-slate-600">
                                  <strong>JD:</strong> {pr.jobDescription}
                                </div>
                              )}
                            </div>
                            {role === "college" && pr.status === "Pending" && (
                              <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                                <button
                                  onClick={() => handlePlacementRequestDecision(pr.id, "Accept")}
                                  className="flex-1 py-2 rounded-lg bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                                </button>
                                <button
                                  onClick={() => handlePlacementRequestDecision(pr.id, "Reject")}
                                  className="flex-1 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  }

                  /* Special Student Join Request Card inside Messenger */
                  if (m.message_type === "college_join_request" && m.join_request) {
                    const jr = m.join_request;
                    return (
                      <React.Fragment key={m.id}>
                        {renderDateDivider}
                        <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className="max-w-md w-full bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
                            <div className="px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-800">Student Join Request</span>
                              <StatusBadge status={jr.status} />
                            </div>
                            <div className="p-4 text-xs space-y-1.5 text-slate-700">
                              <div className="font-bold text-sm text-[#14233B]">{jr.studentName}</div>
                              <div><strong>Enrollment No:</strong> {jr.enrollmentNo}</div>
                              <div><strong>Branch / Course:</strong> {jr.departmentCode} • {jr.courseName}</div>
                              <div><strong>Matched Using:</strong> {jr.enteredCollegeQuery}</div>
                              {jr.cvAttached && (
                                <div className="flex items-center gap-1.5 text-[#0756D9] font-medium pt-1">
                                  <FileText className="w-3.5 h-3.5" /> CV Attached: {jr.cvFileName || "Institutional CV"}
                                </div>
                              )}
                            </div>
                            {role === "college" && jr.status === "Pending" && (
                              <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                                <button
                                  onClick={() => handleStudentJoinDecision(jr.id, "Accept")}
                                  className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                                </button>
                                <button
                                  onClick={() => handleStudentJoinDecision(jr.id, "Reject")}
                                  className="flex-1 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  }

                  /* Call Session Card inside Messenger */
                  if (m.message_type === "call") {
                    const cs = m.call_session;
                    const isJoinable = cs && (cs.status === "ringing" || cs.status === "active") && !activeCall;
                    const isVideo = cs?.callType === "video" || String(m.content || "").toLowerCase().includes("video");
                    return (
                      <React.Fragment key={m.id}>
                        {renderDateDivider}
                        <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className="max-w-xs w-full bg-white rounded-2xl border border-[#D8E3F0] shadow-sm p-3.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                  isVideo ? "bg-[#DCEBFC]/60 text-[#0756D9]" : "bg-emerald-50 text-emerald-600"
                                }`}
                              >
                                {isVideo ? <Video className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#14233B] truncate">{m.content}</div>
                                <div className="text-[10px] text-slate-400">
                                  {m.sender_display_name} •{" "}
                                  {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </div>
                              </div>
                            </div>
                            {isJoinable ? (
                              <button
                                type="button"
                                onClick={() => joinCallFromMessage(cs)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shrink-0"
                              >
                                Join
                              </button>
                            ) : cs?.status ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold capitalize shrink-0">
                                {cs.status}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  }

                  return (
                    <React.Fragment key={m.id}>
                      {renderDateDivider}
                      <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[84%] sm:max-w-md rounded-2xl px-3.5 py-2.5 text-[13px] shadow-sm ${
                            isMine
                              ? "bg-[#DCEBFC] text-[#14233B] rounded-tr-sm"
                              : "bg-white border border-[#D8E3F0] text-[#14233B] rounded-tl-sm"
                          }`}
                        >
                          {m.attachment_name && (
                            <div className="mb-2 p-2.5 rounded-[10px] bg-white border border-[#D8E3F0] flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="px-2 py-1 rounded bg-[#DC2626] text-white text-[10px] font-bold shrink-0">PDF</span>
                                <div className="min-w-0">
                                  <div className="font-semibold text-[#14233B] truncate">{m.attachment_name}</div>
                                  <div className="text-[11px] text-[#64748B]">{m.attachment_size || "456 KB"}</div>
                                </div>
                              </div>
                              <button
                                onClick={() => toast(`Downloaded ${m.attachment_name}`)}
                                className="p-1.5 rounded-[8px] hover:bg-[#EAF3FF] text-[#0756D9] shrink-0"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                          <p className="whitespace-pre-line leading-relaxed break-words">{m.content}</p>
                          <div className="flex items-center justify-end gap-1 mt-1 text-[10.5px] text-[#64748B]">
                            <span>
                              {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            {isMine && <CheckCheck className="w-3.5 h-3.5 text-[#0756D9]" />}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Sticky WhatsApp-Style Bottom Composer */}
              <form onSubmit={handleSend} className="p-2.5 sm:p-3.5 bg-white border-t border-[#D8E3F0] flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAttachSample}
                  title="Attach Schedule PDF"
                  className="p-2.5 rounded-full border border-[#D8E3F0] text-[#64748B] hover:text-[#0756D9] hover:bg-[#EAF3FF] shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 min-w-0 px-4 py-2 rounded-full bg-[#F8FBFF] border border-[#D8E3F0] text-[13px] text-[#14233B] focus:outline-none focus:border-[#0756D9]"
                />
                <button
                  type="submit"
                  className="px-3.5 sm:px-4 py-2 rounded-full bg-[#0756D9] hover:bg-[#0649BA] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-[#64748B] space-y-2">
              <div className="w-12 h-12 rounded-full bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="font-semibold text-sm text-[#14233B]">Placement Hub Messenger</div>
              <p>Select a conversation on the left to start messaging.</p>
            </div>
          )}
        </div>

        {/* Right Info Drawer (Mobile: full pane with Back to Chat; Desktop: right sidebar) */}
        {activeConv && (showInfo || mobilePane === "info") && (
          <div
            className={`${
              mobilePane === "info" ? "flex flex-1" : "hidden"
            } ${showInfo ? "lg:flex" : "lg:hidden"} lg:w-[290px] xl:w-[310px] shrink-0 lg:border-l border-[#D8E3F0] bg-white p-5 flex-col justify-between overflow-y-auto`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setMobilePane("chat")}
                  className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[#0756D9]"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Chat
                </button>
                <span className="text-xs font-bold text-[#14233B] hidden lg:inline">Contact Info</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowInfo(false);
                    setMobilePane("chat");
                  }}
                  className="text-slate-400 hover:text-slate-700 ml-auto"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#082F63] text-white font-bold text-2xl flex items-center justify-center">
                  {(activeConv.display_name || activeConv.title || "C").slice(0, 1).toUpperCase()}
                </div>
                <div className="font-bold text-sm text-[#14233B] mt-3">{activeConv.display_name || activeConv.title}</div>
                <div className="text-xs text-[#64748B] capitalize">{activeConv.peer_role || "Group"}</div>
                <div className="text-[11px] text-[#16A34A] font-semibold mt-1">• Online</div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                {activeConv.subtitle && <div><strong>Category:</strong> {activeConv.subtitle}</div>}
                {activeConv.location && <div><strong>Location:</strong> {activeConv.location}</div>}
                {activeConv.extra_info && <div><strong>Details:</strong> {activeConv.extra_info}</div>}
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                <button
                  onClick={() => updatePref({ isMuted: !activeConv.is_muted })}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                >
                  <span className="flex items-center gap-2"><BellOff className="w-4 h-4 text-slate-400" /> Mute Notifications</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${activeConv.is_muted ? "bg-[#0756D9] text-white" : "bg-slate-200 text-slate-600"}`}>
                    {activeConv.is_muted ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  onClick={() => updatePref({ isPinned: !activeConv.is_pinned })}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                >
                  <span className="flex items-center gap-2"><Pin className="w-4 h-4 text-slate-400" /> Pin Chat</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${activeConv.is_pinned ? "bg-[#0756D9] text-white" : "bg-slate-200 text-slate-600"}`}>
                    {activeConv.is_pinned ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  onClick={() => updatePref({ isBlocked: !activeConv.is_blocked })}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                >
                  <Ban className="w-4 h-4 text-slate-400" /> {activeConv.is_blocked ? "Unblock Contact" : "Block Contact"}
                </button>
                <button
                  onClick={() => updatePref({ clearChat: true })}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-600 font-medium"
                >
                  <Trash2 className="w-4 h-4" /> Clear Chat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Message / Group Modal */}
      <Modal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title={newGroupMode ? "Create Group Conversation" : "Start New Conversation"}
        footer={
          <>
            <button onClick={() => setNewChatOpen(false)} className="px-4 py-2 rounded-lg border border-[#D8E3F0] text-xs font-semibold">
              Cancel
            </button>
            <button onClick={createConversation} className="px-4 py-2 rounded-lg bg-[#0756D9] text-white text-xs font-semibold">
              {newGroupMode ? "Create Group" : "Start Chat"}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {newGroupMode && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Group Name</label>
              <input
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder="e.g., 2026 Hiring Partners"
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
          )}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {contacts.map((ct) => (
              <label key={ct.user_id} className="flex items-center justify-between p-2.5 rounded-xl border border-[#D8E3F0] cursor-pointer hover:bg-slate-50">
                <div>
                  <div className="font-semibold text-[#14233B]">{ct.display_name}</div>
                  <div className="text-[11px] text-[#64748B] capitalize">
                    {ct.role} {ct.subtitle ? `• ${ct.subtitle}` : ""}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={selectedContactIds.includes(ct.user_id)}
                  onChange={() =>
                    setSelectedContactIds((prev) =>
                      newGroupMode
                        ? prev.includes(ct.user_id)
                          ? prev.filter((id) => id !== ct.user_id)
                          : [...prev, ct.user_id]
                        : [ct.user_id]
                    )
                  }
                />
              </label>
            ))}
          </div>
        </div>
      </Modal>
        </>
      )}
    </div>
  );
}
