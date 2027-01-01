"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { User, MapPin, Building2, Lock, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { StatusBadge, useToast } from "@/components/ui";

export default function StudentProfilePage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [student, setStudent] = useState<any>(null);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    apiFetch<{ student: any }>("/student/profile")
      .then((res) => {
        setStudent(res.student);
        if (res.student) {
          setForm({
            fullName: res.student.full_name || "",
            mobile: res.student.mobile || "",
            dob: res.student.dob || "",
            gender: res.student.gender || "",
            address: res.student.address || "",
            city: res.student.city || "",
            state: res.student.state || "",
            pincode: res.student.pincode || "",
            cgpa: res.student.cgpa ? String(res.student.cgpa) : "",
          });
        }
      })
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ student: any }>("/student/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setStudent({ ...student, ...res.student });
      await refreshUser();
      toast("Personal profile updated!");
    } catch (err: any) {
      toast(err.message || "Update failed", "error");
    }
  };

  if (!student) return <div className="p-8 text-sm text-slate-400">Loading student profile...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">Student Panel / My Profile</div>
          <h1 className="ph-page-title mt-1">My Profile</h1>
          <p className="text-[14px] text-[#64748B] mt-1">Manage your personal and account information.</p>
        </div>
        <Link
          href="/student/settings"
          className="ph-btn-secondary px-4 py-2 text-[13px]"
        >
          <Lock className="w-4 h-4 text-[#0756D9]" /> Change Password
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="ph-card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#DCEBFC] text-[#0756D9] font-bold text-xl flex items-center justify-center shrink-0">
            {(student.full_name || "S").slice(0, 1)}
          </div>
          <div className="min-w-0">
            <h2 className="ph-section-title truncate">{student.full_name}</h2>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#0756D9] text-[12px] font-semibold">
              Student Account
            </span>
          </div>
        </div>

        <Link
          href="/student/college"
          className="flex items-center justify-between gap-3 bg-[#EDF4FD]/60 hover:bg-[#DCEBFC]/50 px-3.5 py-3 rounded-[12px] border border-[#D8E3F0] transition w-full sm:w-auto"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Building2 className="w-5 h-5 text-[#0756D9] shrink-0" />
            <div className="text-[13px] min-w-0">
              <div className="font-semibold text-[#14233B] truncate">{student.college_name || "College not connected yet"}</div>
              <div className="text-[#64748B] truncate">
                {student.college_code ? `Code: ${student.college_code}` : "Click to Request to Join College"}
              </div>
            </div>
          </div>
          <StatusBadge status={student.college_id ? "Connected" : "Pending"} />
        </Link>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-4 sm:p-6 space-y-6">
        <div>
          <div className="flex items-center gap-2 font-bold text-[#14233B] border-b border-slate-100 pb-3 mb-4">
            <User className="w-5 h-5 text-[#0756D9]" /> Personal Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
              <input value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input disabled value={student.email || ""} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-slate-50" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input value={form.mobile || ""} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
              <input value={form.dob || ""} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
              <select value={form.gender || ""} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0] bg-white">
                <option value="">Select gender</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current CGPA</label>
              <input value={form.cgpa || ""} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 font-bold text-[#14233B] border-b border-slate-100 pb-3 mb-4">
            <MapPin className="w-5 h-5 text-[#0756D9]" /> Address Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Address *</label>
              <input value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City *</label>
              <input value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">State *</label>
              <input value={form.state || ""} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pincode *</label>
              <input value={form.pincode || ""} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]" />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0756D9] hover:bg-[#0649BA] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5">
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
