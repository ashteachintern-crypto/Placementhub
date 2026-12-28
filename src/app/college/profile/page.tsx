"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  MapPin,
  User,
  Edit3,
  CheckCircle2,
  Copy,
  RefreshCw,
  ExternalLink,
  Save,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export default function CollegeProfilePage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [college, setCollege] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await apiFetch<{ college: any }>("/college/profile");
    setCollege(res.college);
    if (res.college) {
      setForm({
        collegeName: res.college.college_name || "",
        collegeType: res.college.college_type || "Private",
        establishedYear: res.college.established_year || 2010,
        affiliatedUniversity: res.college.affiliated_university || "",
        accreditation: res.college.accreditation || "",
        website: res.college.website || "",
        officialEmail: res.college.official_email || "",
        contactNumber: res.college.contact_number || "",
        country: res.college.country || "India",
        state: res.college.state || "",
        city: res.college.city || "",
        pincode: res.college.pincode || "",
        fullAddress: res.college.full_address || "",
        officerName: res.college.officer_name || "",
        officerDesignation: res.college.officer_designation || "",
        officerEmail: res.college.officer_email || "",
        officerMobile: res.college.officer_mobile || "",
        officerAlternateNumber: res.college.officer_alternate_number || "",
      });
    }
  };

  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ college: any }>("/college/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setCollege(res.college);
      setEditing(false);
      await refreshUser();
      toast("College profile updated!");
    } catch (err: any) {
      toast(err.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const regenerateCode = async () => {
    try {
      const res = await apiFetch<{ college: any }>("/college/profile/regenerate-code", {
        method: "POST",
      });
      setCollege(res.college);
      toast(`New College Code generated: ${res.college.college_code}`);
    } catch (err: any) {
      toast(err.message || "Failed to regenerate code", "error");
    }
  };

  const copyCode = () => {
    if (!college?.college_code) return;
    navigator.clipboard.writeText(college.college_code);
    toast(`Copied College Code: ${college.college_code}`);
  };

  if (!college) {
    return <div className="p-8 text-sm text-slate-400">Loading college profile...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">College Panel / Profile</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">College Profile</h1>
          <p className="text-sm text-slate-500">
            View and manage your college information, generated College Code, and placement officer details.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {college.verified && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Verified
            </span>
          )}
          <button
            onClick={() => setEditing((v) => !v)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Edit3 className="w-4 h-4" /> {editing ? "Cancel Edit" : "Edit Profile"}
          </button>
        </div>
      </div>

      {/* Overview Banner + Shareable College Code */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-36 h-24 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex flex-col items-center justify-center p-3 shrink-0 shadow">
            <Building2 className="w-8 h-8 mb-1 opacity-90" />
            <span className="text-[11px] font-bold tracking-wider uppercase">{college.college_code}</span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{college.college_name}</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
              <span><strong>College Code:</strong> {college.college_code}</span>
              <span>• {college.college_type}</span>
              <span>• Established: {college.established_year}</span>
              <span>• Affiliated to: {college.affiliated_university}</span>
              <span>• Accreditation: {college.accreditation}</span>
            </div>
            {college.website && (
              <a
                href={college.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-2 font-medium"
              >
                {college.website} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Auto-Generated College Code Card (students.pdf Page 3) */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 min-w-[260px]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Student Join College Code
          </div>
          <div className="flex items-center justify-between gap-3 mt-1.5">
            <span className="text-lg font-extrabold tracking-widest text-slate-900">{college.college_code}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyCode}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button
                type="button"
                onClick={regenerateCode}
                title="Regenerate Code"
                className="p-1.5 rounded-lg bg-white border border-blue-200 text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-600 mt-1.5">
            Students can join your college using this code or college name.
          </p>
        </div>
      </div>

      {/* Form Sections */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
            <Building2 className="w-5 h-5 text-blue-600" /> College Information
          </div>
          <div className="space-y-3 text-xs">
            {[
              { label: "College Name *", key: "collegeName" },
              { label: "Affiliated University *", key: "affiliatedUniversity" },
              { label: "Website", key: "website" },
              { label: "Official Email *", key: "officialEmail" },
              { label: "Contact Number *", key: "contactNumber" },
            ].map((field) => (
              <div key={field.key} className="grid grid-cols-3 items-center gap-3">
                <label className="font-semibold text-slate-700">{field.label}</label>
                <input
                  disabled={!editing}
                  value={form[field.key] || ""}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50 text-slate-800"
                />
              </div>
            ))}
            <div className="grid grid-cols-3 items-center gap-3">
              <label className="font-semibold text-slate-700">College Type *</label>
              <select
                disabled={!editing}
                value={form.collegeType || "Private"}
                onChange={(e) => setForm({ ...form, collegeType: e.target.value })}
                className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:bg-slate-50"
              >
                <option>Private</option>
                <option>Government</option>
                <option>Autonomous</option>
              </select>
            </div>
            <div className="grid grid-cols-3 items-center gap-3">
              <label className="font-semibold text-slate-700">Established Year *</label>
              <input
                type="number"
                disabled={!editing}
                value={form.establishedYear || ""}
                onChange={(e) => setForm({ ...form, establishedYear: e.target.value })}
                className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
            <div className="grid grid-cols-3 items-center gap-3">
              <label className="font-semibold text-slate-700">Accreditation</label>
              <input
                disabled={!editing}
                value={form.accreditation || ""}
                onChange={(e) => setForm({ ...form, accreditation: e.target.value })}
                className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
              <MapPin className="w-5 h-5 text-blue-600" /> Address &amp; Location
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Country *</label>
                <input
                  disabled={!editing}
                  value={form.country || ""}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">State *</label>
                <input
                  disabled={!editing}
                  value={form.state || ""}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City *</label>
                <input
                  disabled={!editing}
                  value={form.city || ""}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pincode *</label>
                <input
                  disabled={!editing}
                  value={form.pincode || ""}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">Full Address *</label>
              <input
                disabled={!editing}
                value={form.fullAddress || ""}
                onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
              <User className="w-5 h-5 text-blue-600" /> Placement Officer Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Officer Name *</label>
                <input
                  disabled={!editing}
                  value={form.officerName || ""}
                  onChange={(e) => setForm({ ...form, officerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Designation *</label>
                <input
                  disabled={!editing}
                  value={form.officerDesignation || ""}
                  onChange={(e) => setForm({ ...form, officerDesignation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Email *</label>
                <input
                  disabled={!editing}
                  value={form.officerEmail || ""}
                  onChange={(e) => setForm({ ...form, officerEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  disabled={!editing}
                  value={form.officerMobile || ""}
                  onChange={(e) => setForm({ ...form, officerMobile: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>
        </div>

        {editing && (
          <div className="lg:col-span-12 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
