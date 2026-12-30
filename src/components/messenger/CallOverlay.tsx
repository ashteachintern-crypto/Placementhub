"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  MonitorUp,
  Minimize2,
  Maximize2,
  PhoneCall,
  Volume2,
  AlertCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui";

export interface ActiveMessengerCall {
  id: number;
  conversationId: number;
  callType: "video" | "voice";
  status: "ringing" | "active" | "ended" | "declined";
  peerName: string;
  peerRole?: string;
  isCaller: boolean;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function CallOverlay({
  call,
  minimized,
  onToggleMinimize,
  onClose,
}: {
  call: ActiveMessengerCall;
  minimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
}) {
  const { toast } = useToast();

  const [callType, setCallType] = useState<"video" | "voice">(call.callType);
  const [status, setStatus] = useState<string>(call.status);
  const [elapsed, setElapsed] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(call.callType === "video");
  const [sharingScreen, setSharingScreen] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const appliedOfferRef = useRef(false);
  const appliedAnswerRef = useRef(false);
  const appliedCandidateCountRef = useRef(0);
  const endingRef = useRef(false);
  const elapsedRef = useRef(0);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  const stopAllMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
  }, []);

  const attachLocalPreview = useCallback((stream: MediaStream | null) => {
    if (localVideoRef.current && stream) {
      localVideoRef.current.srcObject = stream;
    }
  }, []);

  const startAudioMeter = useCallback((stream: MediaStream) => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx || stream.getAudioTracks().length === 0) return null;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const iv = window.setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(Math.min(100, Math.round((avg / 140) * 100)));
      }, 140);
      return iv;
    } catch {
      return null;
    }
  }, []);

  // Re-attach streams whenever minimized/expanded toggles remount video elements
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = sharingScreen
        ? screenStreamRef.current
        : localStreamRef.current;
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
    }
  }, [minimized, camOn, sharingScreen, remoteConnected, remoteHasVideo, callType]);

  // Call duration clock
  useEffect(() => {
    const t = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  // Initialize local media, WebRTC peer connection & signaling
  useEffect(() => {
    let cancelled = false;
    let meterTimer: number | null = null;

    async function setupCall() {
      let stream: MediaStream | null = null;
      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: call.callType === "video",
          });
        } catch {
          if (call.callType === "video") {
            try {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              if (!cancelled) {
                setCamOn(false);
                setMediaNotice("Camera unavailable — joined with microphone audio.");
              }
            } catch {
              stream = null;
            }
          }
          if (!stream && !cancelled) {
            setMicOn(false);
            setCamOn(false);
            setMediaNotice("Microphone/camera permission unavailable — call controls remain active.");
          }
        }
      } else {
        setMicOn(false);
        setCamOn(false);
        setMediaNotice("Browser media devices unavailable in this context.");
      }

      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      localStreamRef.current = stream;
      attachLocalPreview(stream);
      if (stream) {
        meterTimer = startAudioMeter(stream);
      }

      if (typeof RTCPeerConnection === "undefined") {
        return;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      const remote = new MediaStream();
      remoteStreamRef.current = remote;

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream!);
        });
      }

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((tr) => remote.addTrack(tr));
        if (event.track.kind === "video") {
          setRemoteHasVideo(true);
        }
        setRemoteConnected(true);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remote;
        if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remote;
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setRemoteConnected(true);
        }
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          apiFetch(`/messenger/calls/${call.id}/signal`, {
            method: "POST",
            body: JSON.stringify({
              candidate: ev.candidate.toJSON(),
              role: call.isCaller ? "caller" : "callee",
            }),
          }).catch(() => {});
        }
      };

      if (call.isCaller) {
        try {
          const offer = await pc.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: true,
          });
          await pc.setLocalDescription(offer);
          await apiFetch(`/messenger/calls/${call.id}/signal`, {
            method: "POST",
            body: JSON.stringify({ offerSdp: offer, role: "caller" }),
          });
        } catch {}
      } else {
        await apiFetch(`/messenger/calls/${call.id}/signal`, {
          method: "POST",
          body: JSON.stringify({ role: "callee", action: "answer" }),
        }).catch(() => {});
      }
    }

    setupCall();

    return () => {
      cancelled = true;
      if (meterTimer) window.clearInterval(meterTimer);
      stopAllMedia();
    };
  }, [call.id, call.callType, call.isCaller, attachLocalPreview, startAudioMeter, stopAllMedia]);

  // Poll call status & exchange WebRTC SDP / ICE signals
  useEffect(() => {
    const poll = window.setInterval(async () => {
      if (endingRef.current) return;
      try {
        const res = await apiFetch<{ call: any }>(`/messenger/calls/${call.id}`);
        const c = res.call;
        if (!c) return;
        setStatus(c.status);

        if (c.status === "ended" || c.status === "declined") {
          endingRef.current = true;
          stopAllMedia();
          toast(
            c.status === "declined" ? `${call.peerName} declined the call.` : "Call ended.",
            "info"
          );
          onCloseRef.current();
          return;
        }

        const pc = pcRef.current;
        if (!pc) return;

        if (call.isCaller) {
          if (c.answer_sdp && !appliedAnswerRef.current && pc.signalingState === "have-local-offer") {
            appliedAnswerRef.current = true;
            await pc.setRemoteDescription(new RTCSessionDescription(c.answer_sdp)).catch(() => {});
          }
          const cands: any[] = Array.isArray(c.callee_candidates) ? c.callee_candidates : [];
          for (let i = appliedCandidateCountRef.current; i < cands.length; i++) {
            await pc.addIceCandidate(new RTCIceCandidate(cands[i])).catch(() => {});
            appliedCandidateCountRef.current = i + 1;
          }
        } else {
          if (c.offer_sdp && !appliedOfferRef.current) {
            appliedOfferRef.current = true;
            await pc.setRemoteDescription(new RTCSessionDescription(c.offer_sdp)).catch(() => {});
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await apiFetch(`/messenger/calls/${call.id}/signal`, {
              method: "POST",
              body: JSON.stringify({
                answerSdp: answer,
                role: "callee",
                action: "answer",
              }),
            }).catch(() => {});
          }
          const cands: any[] = Array.isArray(c.caller_candidates) ? c.caller_candidates : [];
          for (let i = appliedCandidateCountRef.current; i < cands.length; i++) {
            await pc.addIceCandidate(new RTCIceCandidate(cands[i])).catch(() => {});
            appliedCandidateCountRef.current = i + 1;
          }
        }
      } catch {}
    }, 1500);

    return () => window.clearInterval(poll);
  }, [call.id, call.isCaller, call.peerName, stopAllMedia, toast]);

  const handleToggleMic = async () => {
    const stream = localStreamRef.current;
    const audioTracks = stream?.getAudioTracks() || [];
    if (audioTracks.length > 0) {
      const next = !micOn;
      audioTracks.forEach((t) => {
        t.enabled = next;
      });
      setMicOn(next);
      return;
    }
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!localStreamRef.current) {
        localStreamRef.current = audioStream;
      } else {
        audioStream.getAudioTracks().forEach((t) => localStreamRef.current!.addTrack(t));
      }
      audioStream.getAudioTracks().forEach((t) => pcRef.current?.addTrack(t, localStreamRef.current!));
      setMicOn(true);
      setMediaNotice(null);
    } catch {
      toast("Unable to access microphone. Check browser permissions.", "error");
    }
  };

  const handleToggleCam = async () => {
    const stream = localStreamRef.current;
    const videoTracks = stream?.getVideoTracks() || [];
    if (videoTracks.length > 0) {
      const next = !camOn;
      videoTracks.forEach((t) => {
        t.enabled = next;
      });
      setCamOn(next);
      if (next) setCallType("video");
      return;
    }
    try {
      const vidStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const newTrack = vidStream.getVideoTracks()[0];
      if (!newTrack) return;
      if (!localStreamRef.current) {
        localStreamRef.current = vidStream;
      } else {
        localStreamRef.current.addTrack(newTrack);
      }
      attachLocalPreview(localStreamRef.current);
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newTrack);
      } else {
        pcRef.current?.addTrack(newTrack, localStreamRef.current);
      }
      setCamOn(true);
      setCallType("video");
      setMediaNotice(null);
    } catch {
      toast("Camera not detected or permission denied.", "error");
    }
  };

  const handleToggleScreen = async () => {
    if (sharingScreen) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setSharingScreen(false);
      const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
      if (sender) await sender.replaceTrack(camTrack).catch(() => {});
      attachLocalPreview(localStreamRef.current);
      return;
    }
    try {
      const scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const scrTrack = scr.getVideoTracks()[0];
      if (!scrTrack) return;
      screenStreamRef.current = scr;
      setSharingScreen(true);
      setCallType("video");
      if (localVideoRef.current) localVideoRef.current.srcObject = scr;
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(scrTrack);
      } else {
        pcRef.current?.addTrack(scrTrack, scr);
      }
      scrTrack.onended = () => {
        setSharingScreen(false);
        attachLocalPreview(localStreamRef.current);
      };
    } catch {
      toast("Screen sharing cancelled.", "info");
    }
  };

  const handleEndCall = async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    stopAllMedia();
    try {
      await apiFetch(`/messenger/calls/${call.id}/end`, {
        method: "POST",
        body: JSON.stringify({ status: "ended", durationSeconds: elapsedRef.current }),
      });
    } catch {}
    onCloseRef.current();
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  const statusLabel =
    remoteConnected || status === "active"
      ? `Connected • ${mm}:${ss}`
      : call.isCaller
      ? `Calling... • ${mm}:${ss}`
      : `Connecting... • ${mm}:${ss}`;

  if (minimized) {
    return (
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#0C2346] to-[#173A70] text-white flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex items-center justify-center animate-pulse">
            {callType === "video" ? <Video className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
          </span>
          <div>
            <div className="text-xs font-bold">{call.peerName}</div>
            <div className="text-[11px] text-blue-200">{statusLabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMic}
            title={micOn ? "Mute" : "Unmute"}
            className={`p-2 rounded-lg text-xs ${micOn ? "bg-white/10 hover:bg-white/20" : "bg-rose-600"}`}
          >
            {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleToggleCam}
            title={camOn ? "Turn off camera" : "Turn on camera"}
            className={`p-2 rounded-lg text-xs ${camOn ? "bg-white/10 hover:bg-white/20" : "bg-white/5 text-slate-300"}`}
          >
            {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Expand Call View"
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-1"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Expand
          </button>
          <button
            type="button"
            onClick={handleEndCall}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-[11px] font-semibold inline-flex items-center gap-1"
          >
            <PhoneOff className="w-3.5 h-3.5" /> End
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B172C] text-white border-b border-white/10 flex flex-col">
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      {/* Top Call Bar */}
      <div className="px-5 py-3 bg-[#0E203D] border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-400/40 text-blue-300 flex items-center justify-center">
            {callType === "video" ? <Video className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold">{call.peerName}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold uppercase tracking-wide text-blue-200">
                {callType === "video" ? "Video Call" : "Voice Call"}
              </span>
            </div>
            <div className="text-[11px] text-emerald-300 font-medium">{statusLabel}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMinimize}
          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Minimize2 className="w-3.5 h-3.5" /> Chat While on Call
        </button>
      </div>

      {/* Stage Area */}
      <div className="relative p-5 flex flex-col items-center justify-center min-h-[290px] bg-gradient-to-br from-[#0B172C] via-[#102344] to-[#0E203D]">
        {callType === "video" && remoteHasVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full max-h-[290px] rounded-2xl object-cover bg-black border border-white/10"
          />
        ) : (
          <div className="flex flex-col items-center text-center space-y-3 py-4">
            <div className="relative">
              <div
                className={`w-24 h-24 rounded-full bg-gradient-to-br from-[#1D63ED] to-indigo-600 flex items-center justify-center text-3xl font-bold shadow-lg ${
                  !remoteConnected && status === "ringing" ? "animate-pulse" : ""
                }`}
              >
                {call.peerName.slice(0, 1).toUpperCase()}
              </div>
              {micOn && (
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-[#0F2140]">
                  <Volume2 className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <div>
              <div className="text-lg font-bold">{call.peerName}</div>
              <div className="text-xs text-blue-200/80 mt-0.5">
                {remoteConnected
                  ? callType === "video"
                    ? "Connected (peer camera is off)"
                    : "Voice call connected"
                  : call.isCaller
                  ? "Ringing recipient in Placement Hub Messenger..."
                  : "Joining call room..."}
              </div>
            </div>

            {/* Live Voice Waveform Bars */}
            <div className="flex items-end justify-center gap-1 h-6 pt-1">
              {[0.35, 0.7, 1, 0.6, 0.9, 0.45, 0.75].map((mul, idx) => {
                const h = micOn ? Math.max(4, Math.round((audioLevel * mul * 22) / 100)) : 4;
                return (
                  <span
                    key={idx}
                    style={{ height: `${h}px` }}
                    className="w-1.5 rounded-full bg-blue-400 transition-all duration-150"
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Self Preview PiP when Video or Screen Share active */}
        {(camOn || sharingScreen) && (
          <div className="mt-4 sm:mt-0 sm:absolute sm:bottom-4 sm:right-4 w-44 h-28 rounded-xl overflow-hidden border-2 border-white/20 bg-slate-950 shadow-xl">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-medium">
              {sharingScreen ? "Screen Share" : "You"}
            </span>
          </div>
        )}

        {mediaNotice && (
          <div className="mt-3 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {mediaNotice}
          </div>
        )}
      </div>

      {/* Call Controls Dock */}
      <div className="px-5 py-3.5 bg-[#0E203D] border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleToggleMic}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition ${
            micOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-rose-600 hover:bg-rose-700 text-white"
          }`}
        >
          {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {micOn ? "Mute" : "Unmute"}
        </button>

        <button
          type="button"
          onClick={handleToggleCam}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition ${
            camOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-slate-700 hover:bg-slate-600 text-slate-200"
          }`}
        >
          {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          {camOn ? "Camera On" : "Start Video"}
        </button>

        <button
          type="button"
          onClick={handleToggleScreen}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition ${
            sharingScreen ? "bg-blue-600 text-white" : "bg-white/10 hover:bg-white/20 text-white"
          }`}
        >
          <MonitorUp className="w-4 h-4" />
          {sharingScreen ? "Stop Share" : "Share Screen"}
        </button>

        <button
          type="button"
          onClick={handleEndCall}
          className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
        >
          <PhoneOff className="w-4 h-4" /> End Call
        </button>
      </div>
    </div>
  );
}
