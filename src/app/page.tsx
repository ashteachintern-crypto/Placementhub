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
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { roleHomePath, useAuth, UserRole } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export default function AuthGatewayPage() {
  const { user, loading, loginWithSession, demoLogin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [role, setRole] = useState<UserRole>("company");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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
      const res = await apiFetch<{ sent: boolean; demoOtp: string }>("/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({ identifier, role }),
      });
      setOtpSent(true);
      toast(`OTP sent! Demo verification code: ${res.demoOtp}`, "info");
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

  const handleQuickDemo = async (preset: "college" | "company" | "student" | "student_unconnected") => {
    setSubmitting(true);
    try {
      await demoLogin(preset);
      toast("Signed into demo workspace!");
    } catch (err: any) {
      toast(err.message || "Demo login failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF3FB] flex items-center justify-center p-4 lg:p-8">
      <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Hero Panel (Matching company.pdf Page 1) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#163B7A] via-[#1E4E9C] to-[#2B6CB0] text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">Placement Hub</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight mt-8">
              Connect Talent with Top Companies
            </h1>
            <p className="text-blue-100 text-sm mt-3 leading-relaxed">
              A unified placement platform for Colleges, Companies and Students.
            </p>

            <div className="mt-8 bg-white/10 border border-white/15 rounded-2xl p-5 backdrop-blur-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">College Collaboration</div>
                  <div className="text-xs text-blue-100/80">Send requests, sync codes & manage campus drives</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Hiring & Recruitment</div>
                  <div className="text-xs text-blue-100/80">Shortlist CVs, schedule rounds & publish results</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Built-in Meetings</div>
                  <div className="text-xs text-blue-100/80">Host briefings, PPTs & interviews across all panels</div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-4 border-t border-white/15 text-xs text-blue-100/80 flex items-center justify-between">
            <span>Demo Password: <code className="bg-white/15 px-1.5 py-0.5 rounded">demo1234</code></span>
            <span>PostgreSQL + Express</span>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Role Selector Pills */}
            <div className="flex justify-center sm:justify-end">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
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
                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      role === item.key
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 text-center">
              <h2 className="text-2xl font-bold text-slate-900">{roleLabels[role].heading}</h2>
              <p className="text-sm text-slate-500 mt-1">{roleLabels[role].sub}</p>
            </div>

            {!otpMode ? (
              <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4 max-w-md mx-auto">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={roleLabels[role].idLabel}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => setOtpMode(true)}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                >
                  Login <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="flex-shrink mx-3 text-xs text-slate-400">or</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={() => setOtpMode(true)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4 text-blue-600" /> Login with OTP
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4 max-w-md mx-auto">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={roleLabels[role].idLabel}
                    className="w-full pl-10 pr-24 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="absolute right-2 top-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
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
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                )}
                <button
                  type="submit"
                  disabled={submitting || !otpSent}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50"
                >
                  Verify & Login
                </button>
                <button
                  type="button"
                  onClick={() => setOtpMode(false)}
                  className="w-full text-xs text-slate-500 hover:text-slate-800"
                >
                  Back to Password Login
                </button>
              </form>
            )}

            <p className="text-center text-xs text-slate-600 mt-5">
              Don&apos;t have a {role} account?{" "}
              <Link href={`/register?role=${role}`} className="text-blue-600 font-semibold hover:underline">
                Register Now
              </Link>
            </p>
          </div>

          {/* 1-Click Interactive Demo Quick Login */}
          <div className="mt-8 pt-5 border-t border-slate-200">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Quick Interactive Demo Launch
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo("college")}
                className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-blue-800 text-xs font-semibold transition"
              >
                College Panel
                <span className="block text-[10px] font-normal text-blue-600">ABC Institute</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo("company")}
                className="px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold transition"
              >
                Company Panel
                <span className="block text-[10px] font-normal text-indigo-600">ABC Tech Pvt Ltd</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo("student")}
                className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition"
              >
                Student (Verified)
                <span className="block text-[10px] font-normal text-emerald-600">Aarav Sharma</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo("student_unconnected")}
                className="px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition"
              >
                Student (New)
                <span className="block text-[10px] font-normal text-amber-600">Join via Code/CV</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
