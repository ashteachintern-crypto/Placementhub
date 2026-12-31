"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  User,
  Building2,
  Briefcase,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  Video,
  Handshake,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { roleHomePath, useAuth, UserRole } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export default function AuthGatewayPage() {
  const { user, loading, loginWithSession } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [role, setRole] = useState<UserRole>("company");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(roleHomePath(user.role));
    }
  }, [loading, user, router]);

  const roleLabels: Record<UserRole, { heading: string; sub: string; idLabel: string }> = {
    student: {
      heading: "Student Login",
      sub: "Access your student placement dashboard & CV builder",
      idLabel: "Student Email or Mobile Number",
    },
    college: {
      heading: "College Login",
      sub: "Access your college placement cell dashboard",
      idLabel: "Official College Email or Mobile Number",
    },
    company: {
      heading: "Company Login",
      sub: "Access your company placement dashboard",
      idLabel: "Official Email or Mobile Number",
    },
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: any }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password, role }),
      });
      toast(`Welcome back, ${res.user.fullName}!`);
      loginWithSession(res.token, res.user);
    } catch (err: any) {
      toast(err.message || "Invalid login credentials", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async () => {
    if (!identifier.trim()) {
      toast("Please enter your registered email or mobile number", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ sent: boolean; otp?: string }>("/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({ identifier, role }),
      });
      setOtpSent(true);
      toast(
        res.otp ? `OTP sent! Verification code: ${res.otp}` : "OTP sent to your registered contact.",
        "info"
      );
    } catch (err: any) {
      toast(err.message || "Could not send OTP", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: any }>("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ identifier, otp: otpCode, role }),
      });
      toast("Logged in via OTP!");
      loginWithSession(res.token, res.user);
    } catch (err: any) {
      toast(err.message || "OTP verification failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAF3FF] flex items-center justify-center p-4 lg:p-8">
      <div className="max-w-5xl w-full bg-white rounded-[16px] shadow-card border border-[#D8E3F0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Hero Panel */}
        <div className="lg:col-span-5 bg-[#082F63] text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-[10px] bg-[#0756D9] flex items-center justify-center shadow-sm">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-[19px] font-bold tracking-tight text-white">Placement Hub</span>
            </div>

            <h1 className="text-[26px] sm:text-[28px] font-bold leading-tight mt-8 text-white">
              Connect Talent with Top Companies
            </h1>
            <p className="text-[#DCEBFC]/90 text-[14px] mt-3 leading-relaxed">
              A unified placement platform for Colleges, Companies and Students.
            </p>

            <div className="mt-8 bg-white/10 border border-white/15 rounded-[14px] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#0756D9] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-white">College Collaboration</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Send requests, sync codes & manage campus drives</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#0756D9] flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-white">Hiring & Recruitment</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Shortlist CVs, schedule rounds & publish results</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#0756D9] flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-white">Built-in Meetings</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Host briefings, PPTs & interviews across all panels</div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-4 border-t border-white/15 text-[12px] text-[#DCEBFC]/80 flex items-center justify-between">
            <span>Unified Campus Recruitment Portal</span>
            <span>PostgreSQL + Express</span>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between bg-white">
          <div>
            {/* Role Selector Pills */}
            <div className="flex justify-center sm:justify-end">
              <div className="inline-flex bg-[#EAF3FF] p-1 rounded-[10px] border border-[#D8E3F0]">
                {(
                  [
                    { key: "student", label: "Student", icon: <User className="w-3.5 h-3.5" /> },
                    { key: "college", label: "College", icon: <Building2 className="w-3.5 h-3.5" /> },
                    { key: "company", label: "Company", icon: <Briefcase className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setRole(item.key);
                      setOtpMode(false);
                      setOtpSent(false);
                    }}
                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-[8px] text-[13px] font-semibold transition ${
                      role === item.key
                        ? "bg-[#0756D9] text-white shadow-sm"
                        : "text-[#14233B] hover:text-[#0756D9]"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 text-center">
              <h2 className="text-[24px] sm:text-[26px] font-bold text-[#14233B]">{roleLabels[role].heading}</h2>
              <p className="text-[14px] text-[#64748B] mt-1">{roleLabels[role].sub}</p>
            </div>

            {!otpMode ? (
              <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4 max-w-md mx-auto">
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={roleLabels[role].idLabel}
                    className="w-full pl-10 pr-4 py-2.5 rounded-[8px] border border-[#D8E3F0] text-[14px] text-[#14233B]"
                  />
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-[8px] border border-[#D8E3F0] text-[14px] text-[#14233B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-3 text-[#64748B] hover:text-[#14233B]"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <label className="flex items-center gap-2 text-[#64748B] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => setOtpMode(true)}
                    className="text-[#0756D9] font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full ph-btn-primary py-2.5"
                >
                  Login <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-[#D8E3F0]" />
                  <span className="flex-shrink mx-3 text-[12px] text-[#64748B]">or</span>
                  <div className="flex-grow border-t border-[#D8E3F0]" />
                </div>

                <button
                  type="button"
                  onClick={() => setOtpMode(true)}
                  className="w-full ph-btn-secondary py-2.5"
                >
                  <KeyRound className="w-4 h-4 text-[#0756D9]" /> Login with OTP
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4 max-w-md mx-auto">
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={roleLabels[role].idLabel}
                    className="w-full pl-10 pr-24 py-2.5 rounded-[8px] border border-[#D8E3F0] text-[14px] text-[#14233B]"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="absolute right-2 top-1.5 px-3 py-1.5 rounded-[8px] bg-[#DCEBFC] text-[#0756D9] text-[12px] font-semibold hover:bg-[#BFD7F8]"
                  >
                    {otpSent ? "Resend" : "Send OTP"}
                  </button>
                </div>
                {otpSent && (
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-4 py-2.5 rounded-[8px] border border-[#D8E3F0] text-[14px] text-[#14233B]"
                  />
                )}
                <button
                  type="submit"
                  disabled={submitting || !otpSent}
                  className="w-full ph-btn-primary py-2.5"
                >
                  Verify &amp; Login
                </button>
                <button
                  type="button"
                  onClick={() => setOtpMode(false)}
                  className="w-full text-[13px] font-medium text-[#64748B] hover:text-[#14233B]"
                >
                  Back to Password Login
                </button>
              </form>
            )}

            <p className="text-center text-[13px] text-[#64748B] mt-6">
              Don&apos;t have a {role} account?{" "}
              <Link href={`/register?role=${role}`} className="text-[#0756D9] font-semibold hover:underline">
                Register Now
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
