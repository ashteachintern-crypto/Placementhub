"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  MapPin,
  Users,
  Edit3,
  CheckCircle2,
  ExternalLink,
  Save,
  Mail,
  Phone,
  Calendar,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export default function CompanyProfilePage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [company, setCompany] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    apiFetch<{ company: any }>("/company/profile")
      .then((res) => {
        setCompany(res.company);
        if (res.company) {
          setForm({
            companyName: res.company.company_name || "",
            businessType: res.company.business_type || "Private Limited",
            industry: res.company.industry || "",
            website: res.company.website || "",
            officialEmail: res.company.official_email || "",
            contactNumber: res.company.contact_number || "",
            officeAddress: res.company.office_address || "",
            city: res.company.city || "",
            state: res.company.state || "",
            pincode: res.company.pincode || "",
            repName: res.company.rep_name || "",
            repDesignation: res.company.rep_designation || "",
            repMobile: res.company.rep_mobile || "",
            repEmail: res.company.rep_email || "",
          });
        }
      })
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ company: any }>("/company/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setCompany(res.company);
      setEditing(false);
      await refreshUser();
      toast("Company profile updated!");
    } catch (err: any) {
      toast(err.message || "Update failed", "error");
    }
  };

  if (!company) return <div className="p-8 text-sm text-slate-400">Loading company profile...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">Company Panel / My Profile</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">My Profile</h1>
          <p className="text-sm text-slate-500">View and manage your company information and representative details.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" /> {company.status || "Active"}
          </span>
          <button
            onClick={() => setEditing((v) => !v)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Edit3 className="w-4 h-4" /> {editing ? "Cancel" : "Edit Profile"}
          </button>
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-24 h-24 rounded-2xl bg-[#0D2448] text-white flex flex-col items-center justify-center shrink-0 p-2 text-center shadow">
          <span className="text-2xl font-extrabold">{company.short_code || company.company_name.slice(0, 1)}</span>
          <span className="text-[10px] text-blue-200 truncate w-full">{company.company_name.split(" ")[0]}</span>
        </div>
        <div className="space-y-2 flex-1">
          <h2 className="text-xl font-bold text-slate-900">{company.company_name}</h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
            <span>
              Business Type:{" "}
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">{company.business_type}</span>
            </span>
            {company.website && (
              <a href={company.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                {company.website} <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> Registered:{" "}
              {new Date(company.registered_date || company.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {company.official_email}</span>
            <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {company.contact_number}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
              <Building2 className="w-5 h-5 text-blue-600" /> Company Information
            </div>
            <div className="space-y-3 text-xs">
              {[
                { label: "Company Name *", key: "companyName" },
                { label: "Business Type *", key: "businessType" },
                { label: "Company Website", key: "website" },
                { label: "Official Email *", key: "officialEmail" },
                { label: "Contact Number *", key: "contactNumber" },
              ].map((f) => (
                <div key={f.key} className="grid grid-cols-3 items-center gap-3">
                  <label className="font-semibold text-slate-700">{f.label}</label>
                  <input
                    disabled={!editing}
                    value={form[f.key] || ""}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
              <MapPin className="w-5 h-5 text-blue-600" /> Address &amp; Location
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Registered Office Address *</label>
                <textarea
                  rows={2}
                  disabled={!editing}
                  value={form.officeAddress || ""}
                  onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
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
                  <label className="block font-semibold text-slate-700 mb-1">State *</label>
                  <input
                    disabled={!editing}
                    value={form.state || ""}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PIN Code *</label>
                  <input
                    disabled={!editing}
                    value={form.pincode || ""}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
            <Users className="w-5 h-5 text-blue-600" /> Authorized Representative
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                disabled={!editing}
                value={form.repName || ""}
                onChange={(e) => setForm({ ...form, repName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Designation *</label>
              <input
                disabled={!editing}
                value={form.repDesignation || ""}
                onChange={(e) => setForm({ ...form, repDesignation: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
              <input
                disabled={!editing}
                value={form.repMobile || ""}
                onChange={(e) => setForm({ ...form, repMobile: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                disabled={!editing}
                value={form.repEmail || ""}
                onChange={(e) => setForm({ ...form, repEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {editing && (
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
