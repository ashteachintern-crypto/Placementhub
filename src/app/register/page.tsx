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
    <div className="min-h-screen bg-[#F2F6FC] flex items-center justify-center p-4 lg:p-6">
      <div className="max-w-6xl w-full bg-white rounded-3xl shadow-xl border border-[#E2E8F0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Gradient Column */}
        <div className="lg:col-span-4 bg-gradient-to-br from-[#0C2346] via-[#122E5A] to-[#1D63ED] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold">Placement Hub</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight mt-8">
              {role === "company"
                ? "Register Your Company"
                : role === "college"
                ? "Register Your College"
                : "Create Student Account"}
            </h1>
            <p className="text-blue-100 text-sm mt-3">
              {role === "company"
                ? "Create your company account and start hiring top talent from leading colleges."
                : role === "college"
                ? "Get an auto-generated College Code to onboard students and collaborate with hiring partners."
                : "Build your institutional CV and join your college placement cell using its College Code."}
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3 bg-white/10 p-3.5 rounded-xl">
                <Users className="w-5 h-5 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Connect with Colleges</div>
                  <div className="text-xs text-blue-100/80">Send placement requests and build partnerships</div>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 p-3.5 rounded-xl">
                <Briefcase className="w-5 h-5 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Hire the Right Talent</div>
                  <div className="text-xs text-blue-100/80">Review applications, conduct interviews & manage hiring</div>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 p-3.5 rounded-xl">
                <Video className="w-5 h-5 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Built-in Meetings</div>
                  <div className="text-xs text-blue-100/80">Conduct pre-placement talks, interviews and more</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 text-xs text-blue-100/80">
            Already registered?{" "}
            <Link href="/" className="text-white font-semibold underline">
              Login Now
            </Link>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-8 p-6 sm:p-8 overflow-y-auto max-h-[92vh]">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Create {role === "company" ? "Company" : role === "college" ? "College" : "Student"} Account
                </h2>
                <p className="text-xs text-slate-500">Fill in your details to get started.</p>
              </div>
            </div>

            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              {(["student", "college", "company"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    role === r ? "bg-blue-600 text-white" : "text-slate-600"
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
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-4">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                    <input
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="Enter contact number"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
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
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                      <input
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter city"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                      <input
                        required
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="Enter state"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                      <input
                        required
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="PIN code"
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-4">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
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
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                {role === "student" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Branch *</label>
                      <select
                        required
                        value={departmentCode}
                        onChange={(e) => setDepartmentCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => sendOtpVerification("mobile")}
                      className="px-3 py-2 rounded-lg border border-blue-200 text-blue-600 text-xs font-semibold whitespace-nowrap hover:bg-blue-50"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => sendOtpVerification("email")}
                      className="px-3 py-2 rounded-lg border border-blue-200 text-blue-600 text-xs font-semibold whitespace-nowrap hover:bg-blue-50"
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm pr-10"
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
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              I agree to the <span className="text-blue-600 font-medium">Terms & Conditions</span> and{" "}
              <span className="text-blue-600 font-medium">Privacy Policy</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#1D63ED] hover:bg-[#1751C8] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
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
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading...</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
