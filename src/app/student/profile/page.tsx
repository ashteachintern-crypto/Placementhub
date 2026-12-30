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
          <div className="text-xs font-medium text-slate-500">Student Panel / My Profile</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">My Profile</h1>
          <p className="text-sm text-slate-500">Manage your personal and account information.</p>
        </div>
        <Link
          href="/student/settings"
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Lock className="w-4 h-4 text-blue-600" /> Change Password
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 font-bold text-xl flex items-center justify-center">
            {(student.full_name || "S").slice(0, 1)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{student.full_name}</h2>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              Student Account
            </span>
          </div>
        </div>

        <Link
          href="/student/college"
          className="flex items-center gap-3 bg-[#F8FAFC] hover:bg-[#EDF4FF] px-4 py-3 rounded-xl border border-[#E2E8F0] transition"
        >
          <Building2 className="w-5 h-5 text-[#1D63ED]" />
          <div className="text-xs">
            <div className="font-bold text-slate-900">{student.college_name || "College not connected yet"}</div>
            <div className="text-slate-500">
              {student.college_code ? `Code: ${student.college_code}` : "Click to Request to Join College"}
            </div>
          </div>
          <StatusBadge status={student.college_id ? "Connected" : "Pending"} />
        </Link>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-6">
        <div>
          <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            <User className="w-5 h-5 text-blue-600" /> Personal Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
              <input value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input disabled value={student.email || ""} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input value={form.mobile || ""} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
              <input value={form.dob || ""} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
              <select value={form.gender || ""} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option value="">Select gender</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current CGPA</label>
              <input value={form.cgpa || ""} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            <MapPin className="w-5 h-5 text-blue-600" /> Address Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Address *</label>
              <input value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City *</label>
              <input value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">State *</label>
              <input value={form.state || ""} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pincode *</label>
              <input value={form.pincode || ""} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200" />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
