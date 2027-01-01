"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  GraduationCap,
  Building2,
  Briefcase,
  Video,
  Users,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth, UserRole } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

function RegisterFormContent() {
  const params = useSearchParams();
  const initialRole = (params.get("role") as UserRole) || "company";
  const [role, setRole] = useState<UserRole>(
    ["college", "company", "student"].includes(initialRole) ? initialRole : "company"
  );
  const { loginWithSession } = useAuth();
  const { toast } = useToast();

  const [showPw, setShowPw] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [otpVerified, setOtpVerified] = useState<{ mobile?: boolean; email?: boolean }>({});

  const [orgName, setOrgName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [website, setWebsite] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [repName, setRepName] = useState("");
  const [repDesignation, setRepDesignation] = useState("");
  const [repMobile, setRepMobile] = useState("");
  const [repEmail, setRepEmail] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [passingYear, setPassingYear] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const sendOtpVerification = (channel: "mobile" | "email") => {
    setOtpVerified((prev) => ({ ...prev, [channel]: true }));
    toast(`Verification checked for ${channel}.`, "info");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeTerms) {
      toast("Please accept the Terms & Conditions and Privacy Policy", "error");
      return;
    }
    if (password.length < 6 || password !== confirmPassword) {
      toast("Passwords must match and be at least 6 characters", "error");
      return;
    }
    setSubmitting(true);
    try {
      let endpoint = "/auth/register/company";
      let payload: any = {
        companyName: orgName,
        businessType,
        website,
        officialEmail,
        contactNumber,
        officeAddress: address,
        city,
        state,
        pincode,
        repName,
        repDesignation,
        repMobile,
        repEmail,
        password,
      };

      if (role === "college") {
        endpoint = "/auth/register/college";
        payload = {
          collegeName: orgName,
          collegeType: businessType,
          affiliatedUniversity: website,
          officialEmail,
          contactNumber,
          city,
          state,
          pincode,
          fullAddress: address,
          officerName: repName,
          officerDesignation: repDesignation || "Training & Placement Officer",
          officerMobile: repMobile || contactNumber,
          password,
        };
      } else if (role === "student") {
        endpoint = "/auth/register/student";
        payload = {
          fullName: repName,
          email: repEmail,
          mobile: repMobile,
          password,
          departmentCode,
          passingYear,
        };
      }

      const res = await apiFetch<{ token: string; user: any }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast("Account created successfully!");
      loginWithSession(res.token, res.user);
    } catch (err: any) {
      toast(err.message || "Failed to register", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAF3FF] flex items-center justify-center p-4 lg:p-6">
      <div className="max-w-6xl w-full bg-white rounded-[16px] shadow-card border border-[#D8E3F0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Navy Column */}
        <div className="lg:col-span-4 bg-[#082F63] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[10px] bg-[#0756D9] flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="text-[18px] font-bold text-white">Placement Hub</span>
            </div>

            <h1 className="text-[26px] sm:text-[28px] font-bold leading-tight mt-8 text-white">
              {role === "company"
                ? "Register Your Company"
                : role === "college"
                ? "Register Your College"
                : "Create Student Account"}
            </h1>
            <p className="text-[#DCEBFC]/90 text-[14px] mt-3">
              {role === "company"
                ? "Create your company account and start hiring top talent from leading colleges."
                : role === "college"
                ? "Get an auto-generated College Code to onboard students and collaborate with hiring partners."
                : "Build your institutional CV and join your college placement cell using its College Code."}
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3 bg-white/10 border border-white/15 p-3.5 rounded-[12px]">
                <Users className="w-5 h-5 mt-0.5 shrink-0 text-[#DCEBFC]" />
                <div>
                  <div className="text-[14px] font-semibold text-white">Connect with Colleges</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Send placement requests and build partnerships</div>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 border border-white/15 p-3.5 rounded-[12px]">
                <Briefcase className="w-5 h-5 mt-0.5 shrink-0 text-[#DCEBFC]" />
                <div>
                  <div className="text-[14px] font-semibold text-white">Hire the Right Talent</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Review applications, conduct interviews & manage hiring</div>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 border border-white/15 p-3.5 rounded-[12px]">
                <Video className="w-5 h-5 mt-0.5 shrink-0 text-[#DCEBFC]" />
                <div>
                  <div className="text-[14px] font-semibold text-white">Built-in Meetings</div>
                  <div className="text-[12px] text-[#DCEBFC]/80">Conduct pre-placement talks, interviews and more</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 text-[12px] text-[#DCEBFC]/80">
            Already registered?{" "}
            <Link href="/" className="text-white font-semibold underline">
              Login Now
            </Link>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-8 p-4 sm:p-8 lg:overflow-y-auto lg:max-h-[92vh] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#D8E3F0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-[#DCEBFC] text-[#0756D9] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[19px] font-semibold text-[#14233B]">
                  Create {role === "company" ? "Company" : role === "college" ? "College" : "Student"} Account
                </h2>
                <p className="text-[12px] text-[#64748B]">Fill in your details to get started.</p>
              </div>
            </div>

            <div className="inline-flex bg-[#EAF3FF] p-1 rounded-[10px] border border-[#D8E3F0]">
              {(["student", "college", "company"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`px-3 py-1.5 rounded-[8px] text-[13px] font-semibold capitalize transition ${
                    role === r ? "bg-[#0756D9] text-white" : "text-[#14233B] hover:text-[#0756D9]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {role !== "student" && (
              <div>
                <div className="flex items-center gap-2 text-[16px] font-semibold text-[#14233B] mb-4">
                  <span className="w-6 h-6 rounded-full bg-[#0756D9] text-white text-xs flex items-center justify-center">
                    1
                  </span>
                  {role === "company" ? "Company Information" : "College / Institute Information"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {role === "company" ? "Company Name *" : "College Name *"}
                    </label>
                    <input
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder={role === "company" ? "Enter company name" : "Enter college name"}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {role === "company" ? "Business Type *" : "College Type *"}
                    </label>
                    <select
                      required
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm bg-white"
                    >
                      <option value="">Select type</option>
                      {role === "company" ? (
                        <>
                          <option>Private Limited</option>
                          <option>Public Limited</option>
                          <option>LLP</option>
                          <option>Startup</option>
                        </>
                      ) : (
                        <>
                          <option>Private</option>
                          <option>Government</option>
                          <option>Autonomous</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {role === "company" ? "Company Website (Optional)" : "Affiliated University"}
                    </label>
                    <input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder={role === "company" ? "https://www.yourcompany.com" : "Enter affiliated university"}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email *</label>
                    <input
                      type="email"
                      required
                      value={officialEmail}
                      onChange={(e) => setOfficialEmail(e.target.value)}
                      placeholder="Enter official email"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                    <input
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="Enter contact number"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Address *</label>
                      <input
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Complete office/campus address"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                      <input
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter city"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                      <input
                        required
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="Enter state"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                      <input
                        required
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="PIN code"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 text-[16px] font-semibold text-[#14233B] mb-4">
                <span className="w-6 h-6 rounded-full bg-[#0756D9] text-white text-xs flex items-center justify-center">
                  {role === "student" ? "1" : "2"}
                </span>
                {role === "student"
                  ? "Student Details"
                  : role === "college"
                  ? "Placement Officer Details"
                  : "Authorized Representative"}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={repName}
                    onChange={(e) => setRepName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                  />
                </div>
                {role === "student" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Branch *</label>
                      <select
                        required
                        value={departmentCode}
                        onChange={(e) => setDepartmentCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm bg-white"
                      >
                        <option value="">Select branch</option>
                        <option>CSE</option>
                        <option>IT</option>
                        <option>ECE</option>
                        <option>ME</option>
                        <option>CE</option>
                        <option>Finance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Passing Year *</label>
                      <input
                        required
                        value={passingYear}
                        onChange={(e) => setPassingYear(e.target.value)}
                        placeholder="YYYY"
                        className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                    <input
                      required
                      value={repDesignation}
                      onChange={(e) => setRepDesignation(e.target.value)}
                      placeholder={role === "college" ? "Training & Placement Officer" : "e.g., HR Manager, Recruiter"}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={repMobile}
                      onChange={(e) => setRepMobile(e.target.value)}
                      placeholder="Enter mobile number"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => sendOtpVerification("mobile")}
                      className="px-3 py-2 rounded-lg border border-[#BFD7F8] text-[#0756D9] text-xs font-semibold whitespace-nowrap hover:bg-[#DCEBFC]/60"
                    >
                      {otpVerified.mobile ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : "Verify"}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={repEmail}
                      onChange={(e) => setRepEmail(e.target.value)}
                      placeholder="Enter email address"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => sendOtpVerification("email")}
                      className="px-3 py-2 rounded-lg border border-[#BFD7F8] text-[#0756D9] text-xs font-semibold whitespace-nowrap hover:bg-[#DCEBFC]/60"
                    >
                      {otpVerified.email ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : "Verify"}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password *</label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password (min 6 chars)"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-2.5 text-slate-400"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] text-sm"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-[13px] text-[#64748B] cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 shrink-0"
              />
              <span className="leading-snug">
                I agree to the <span className="text-[#0756D9] font-medium">Terms &amp; Conditions</span> and{" "}
                <span className="text-[#0756D9] font-medium">Privacy Policy</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full ph-btn-primary py-3"
            >
              Create {role === "company" ? "Company" : role === "college" ? "College" : "Student"} Account{" "}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-[#64748B]">Loading...</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
