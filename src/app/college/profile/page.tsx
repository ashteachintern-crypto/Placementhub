"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Landmark,
  MapPin,
  User,
  Edit3,
  CheckCircle2,
  Copy,
  RefreshCw,
  ExternalLink,
  Save,
  Calendar,
  Award,
  BadgeCheck,
  Globe,
  Mail,
  Phone,
  ArrowUpRight,
  Camera,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { readAndResizeImageFile } from "@/lib/image-upload";
import { useConfirm, useToast } from "@/components/ui";

const ACCREDITATION_OPTIONS = ["NAAC A", "NAAC A+", "NAAC A++", "NAAC B+", "NAAC B", "NBA Accredited"];
const STATE_OPTIONS = [
  "Madhya Pradesh",
  "Maharashtra",
  "Karnataka",
  "Delhi",
  "Uttar Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Gujarat",
  "Rajasthan",
  "West Bengal",
];
const COUNTRY_OPTIONS = ["India", "United States", "United Kingdom", "Canada", "Australia"];

export default function CollegeProfilePage() {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [college, setCollege] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    const res = await apiFetch<{ college: any }>("/college/profile");
    setCollege(res.college);
    if (res.college) {
      setForm({
        collegeName: res.college.college_name || "",
        collegeType: res.college.college_type || "",
        establishedYear: res.college.established_year || "",
        affiliatedUniversity: res.college.affiliated_university || "",
        accreditation: res.college.accreditation || "",
        website: res.college.website || "",
        officialEmail: res.college.official_email || "",
        contactNumber: res.college.contact_number || "",
        country: res.college.country || "",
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
    const ok = await confirm({
      title: "Regenerate College Code?",
      message: `Are you sure you want to regenerate your College Code (${college?.college_code})? New students will need the new code to join.`,
      confirmText: "Yes, Regenerate",
      tone: "warning",
    });
    if (!ok) return;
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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await readAndResizeImageFile(file);
      const res = await apiFetch<{ college: any }>("/college/profile", {
        method: "PUT",
        body: JSON.stringify({ bannerImageUrl: dataUrl }),
      });
      setCollege(res.college);
      await refreshUser();
      toast("College profile photo uploaded!");
    } catch (err: any) {
      toast(err.message || "Failed to upload photo", "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePhotoRemove = async () => {
    const ok = await confirm({
      title: "Remove College Photo?",
      message: "Are you sure you want to remove the uploaded college profile photo?",
      confirmText: "Yes, Remove",
      tone: "danger",
    });
    if (!ok) return;
    setUploadingPhoto(true);
    try {
      const res = await apiFetch<{ college: any }>("/college/profile", {
        method: "PUT",
        body: JSON.stringify({ bannerImageUrl: null }),
      });
      setCollege(res.college);
      await refreshUser();
      toast("College profile photo removed");
    } catch (err: any) {
      toast(err.message || "Failed to remove photo", "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (!college) {
    return <div className="p-8 text-sm text-slate-400">Loading college profile...</div>;
  }

  const websiteHref = college.website
    ? college.website.startsWith("http")
      ? college.website
      : `https://${college.website}`
    : "";
  const websiteDisplay = college.website ? college.website.replace(/^https?:\/\//i, "") : "";
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${college.college_name} ${college.full_address || `${college.city}, ${college.state}`}`
  )}`;

  const accreditationChoices = ACCREDITATION_OPTIONS.includes(form.accreditation)
    ? ACCREDITATION_OPTIONS
    : [form.accreditation, ...ACCREDITATION_OPTIONS].filter(Boolean);
  const stateChoices = STATE_OPTIONS.includes(form.state)
    ? STATE_OPTIONS
    : [form.state, ...STATE_OPTIONS].filter(Boolean);
  const countryChoices = COUNTRY_OPTIONS.includes(form.country)
    ? COUNTRY_OPTIONS
    : [form.country, ...COUNTRY_OPTIONS].filter(Boolean);

  const viewFieldCls =
    "w-full px-3.5 py-2 rounded-lg border border-[#D8E3F0] bg-white text-[13px] font-medium text-[#14233B] disabled:bg-white disabled:text-[#14233B]";
  const editFieldCls =
    "w-full px-3.5 py-2 rounded-lg border border-[#93C5FD] bg-white text-[13px] font-medium text-[#14233B]";
  const inputCls = editing ? editFieldCls : viewFieldCls;

  return (
    <div className="space-y-5">
      {/* Header matching design system */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">College Panel / Profile</div>
          <h1 className="ph-page-title mt-1">
            College Profile
          </h1>
          <p className="text-[14px] text-[#64748B] mt-1">
            View and manage your college information, address and placement officer details.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {college.verified && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-emerald-50 text-[#16A34A] border border-emerald-200 text-[13px] font-semibold">
              <CheckCircle2 className="w-4 h-4 fill-[#16A34A] text-white" /> Verified
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="ph-btn-primary px-4 py-2"
          >
            <Edit3 className="w-4 h-4" /> {editing ? "Cancel Edit" : "Edit Profile"}
          </button>
        </div>
      </div>

      {/* Overview Hero Card matching screenshot */}
      <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 flex flex-col md:flex-row md:items-center gap-5">
        <div className="w-full md:w-48 shrink-0 space-y-2">
          <div className="w-full h-28 rounded-xl overflow-hidden border border-[#D8E3F0] bg-[#EBF3FF]">
            <img
              src={college.banner_image_url || "/images/college-campus.jpg"}
              alt={college.college_name}
              className="w-full h-full object-cover"
            />
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#D8E3F0] bg-[#F8FBFF] hover:bg-[#DCEBFC]/60 text-[#0756D9] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60"
            >
              <Camera className="w-3.5 h-3.5" />
              {uploadingPhoto ? "Uploading..." : college.banner_image_url ? "Change Photo" : "Upload Photo"}
            </button>
            {college.banner_image_url && (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={handlePhotoRemove}
                title="Remove custom photo"
                className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-[#DC2626] transition disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-[#14233B] tracking-tight">{college.college_name}</h2>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[13px] text-[#334155]">
            <span className="inline-flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-[#475569]" />
              <span>College Code:</span>
              <strong className="font-semibold text-[#14233B]">{college.college_code}</strong>
              <button
                type="button"
                onClick={copyCode}
                title="Copy College Code"
                className="p-1 rounded hover:bg-[#EDF4FD] text-[#0756D9]"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={regenerateCode}
                title="Regenerate College Code"
                className="p-1 rounded hover:bg-[#EDF4FD] text-[#64748B] hover:text-[#0756D9]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </span>

            <span className="hidden sm:inline-block h-3.5 w-px bg-[#D8E3F0]" />

            <span className="px-2.5 py-0.5 rounded-md bg-[#EBF3FF] text-[#0756D9] text-xs font-semibold">
              {college.college_type}
            </span>

            <span className="hidden sm:inline-block h-3.5 w-px bg-[#D8E3F0]" />

            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#475569]" />
              <span>Established:</span>
              <span className="font-medium text-[#14233B]">{college.established_year}</span>
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[13px] text-[#334155]">
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#475569]" />
              <span>Affiliated to:</span>
              <span className="font-medium text-[#14233B]">{college.affiliated_university}</span>
            </span>

            <span className="hidden sm:inline-block h-3.5 w-px bg-[#D8E3F0]" />

            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-[#475569]" />
              <span>Accreditation:</span>
              <span className="font-medium text-[#14233B]">{college.accreditation || "NAAC A"}</span>
            </span>

            {websiteDisplay && (
              <>
                <span className="hidden sm:inline-block h-3.5 w-px bg-[#D8E3F0]" />
                <a
                  href={websiteHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#0756D9] hover:underline font-medium"
                >
                  <Globe className="w-4 h-4 text-[#1E293B]" />
                  {websiteDisplay}
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Sections matching screenshot */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Card: College Information */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-base font-bold text-[#14233B] border-b border-[#D8E3F0] pb-3.5">
            <Landmark className="w-5 h-5 text-[#0756D9]" />
            <span>College Information</span>
          </div>

          <div className="space-y-3">
            {/* College Name * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                College Name <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8">
                <input
                  disabled={!editing}
                  value={form.collegeName || ""}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* College Code * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                College Code <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <input
                  disabled
                  value={college.college_code || ""}
                  className={`${viewFieldCls} pr-16`}
                />
                <div className="absolute right-2 top-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={copyCode}
                    title="Copy Code"
                    className="p-1 rounded hover:bg-[#EDF4FD] text-[#0756D9]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={regenerateCode}
                    title="Regenerate Code"
                    className="p-1 rounded hover:bg-[#EDF4FD] text-[#64748B]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* College Type * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                College Type <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8">
                <select
                  disabled={!editing}
                  value={form.collegeType || "Private"}
                  onChange={(e) => setForm({ ...form, collegeType: e.target.value })}
                  className={inputCls}
                >
                  <option>Private</option>
                  <option>Government</option>
                  <option>Autonomous</option>
                </select>
              </div>
            </div>

            {/* Established Year * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Established Year <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <input
                  type="number"
                  disabled={!editing}
                  value={form.establishedYear || ""}
                  onChange={(e) => setForm({ ...form, establishedYear: e.target.value })}
                  className={`${inputCls} pr-9`}
                />
                <Calendar className="w-4 h-4 text-[#475569] absolute right-3 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* Affiliated University * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Affiliated University <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8">
                <input
                  disabled={!editing}
                  value={form.affiliatedUniversity || ""}
                  onChange={(e) => setForm({ ...form, affiliatedUniversity: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Accreditation */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Accreditation
              </label>
              <div className="sm:col-span-8">
                <select
                  disabled={!editing}
                  value={form.accreditation || "NAAC A"}
                  onChange={(e) => setForm({ ...form, accreditation: e.target.value })}
                  className={inputCls}
                >
                  {accreditationChoices.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Website */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Website
              </label>
              <div className="sm:col-span-8 relative">
                <input
                  disabled={!editing}
                  value={form.website || ""}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className={`${inputCls} pr-10`}
                />
                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noreferrer"
                    title="Visit Website"
                    className="absolute right-2.5 top-2 p-0.5 text-[#0756D9] hover:bg-[#EDF4FD] rounded"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            {/* Official Email * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Official Email <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <Mail className="w-4 h-4 text-[#475569] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  disabled={!editing}
                  value={form.officialEmail || ""}
                  onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            {/* Contact Number * */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3">
              <label className="sm:col-span-4 text-[13px] font-semibold text-[#14233B]">
                Contact Number <span className="text-rose-500">*</span>
              </label>
              <div className="sm:col-span-8 relative">
                <Phone className="w-4 h-4 text-[#475569] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  disabled={!editing}
                  value={form.contactNumber || ""}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Address & Location + Placement Officer Details */}
        <div className="lg:col-span-6 space-y-5">
          {/* Card 1: Address & Location */}
          <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#14233B] border-b border-[#D8E3F0] pb-3.5">
              <MapPin className="w-5 h-5 text-[#0756D9]" />
              <span>Address &amp; Location</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-3">
                <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                  Country <span className="text-rose-500">*</span>
                </label>
                <select
                  disabled={!editing}
                  value={form.country || "India"}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className={inputCls}
                >
                  {countryChoices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                  State <span className="text-rose-500">*</span>
                </label>
                <select
                  disabled={!editing}
                  value={form.state || "Madhya Pradesh"}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className={inputCls}
                >
                  {stateChoices.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  disabled={!editing}
                  value={form.city || ""}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                  Pincode <span className="text-rose-500">*</span>
                </label>
                <input
                  disabled={!editing}
                  value={form.pincode || ""}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                Full Address <span className="text-rose-500">*</span>
              </label>
              <input
                disabled={!editing}
                value={form.fullAddress || ""}
                onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
                className={inputCls}
              />
            </div>

            {/* Google Maps Preview Bar matching screenshot */}
            <div className="rounded-xl border border-[#D8E3F0] bg-[#F8FAFC] overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pr-3 sm:pr-4 pb-2.5 sm:pb-0 min-h-[56px]">
              <div className="flex items-center gap-3 h-14 sm:h-14 min-w-0">
                {/* Stylized Mini Map Graphic */}
                <div className="relative w-24 sm:w-28 h-full bg-[#EEF4EA] border-r border-[#D8E3F0] overflow-hidden shrink-0">
                  <svg viewBox="0 0 112 56" className="w-full h-full">
                    <rect width="112" height="56" fill="#F1F5EE" />
                    <rect x="8" y="6" width="28" height="18" rx="3" fill="#DDEED8" />
                    <rect x="68" y="28" width="34" height="22" rx="3" fill="#DDEED8" />
                    <path d="M0 28 L112 18" stroke="#FFFFFF" strokeWidth="4" />
                    <path d="M48 0 L58 56" stroke="#FFFFFF" strokeWidth="4" />
                    <path d="M0 44 L112 48" stroke="#D8E3F0" strokeWidth="2" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-[#EF4444] fill-[#EF4444]/20 drop-shadow-sm" />
                  </div>
                </div>
                <span className="text-[13px] font-bold text-[#14233B] leading-snug pr-2">
                  College Location (Google Maps)
                </span>
              </div>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[#0756D9] hover:underline inline-flex items-center gap-1 shrink-0 pl-3 sm:pl-0"
              >
                View on Maps <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Card 2: Placement Officer Details matching screenshot */}
          <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#14233B] border-b border-[#D8E3F0] pb-3.5">
              <User className="w-5 h-5 text-[#0756D9]" />
              <span>Placement Officer Details</span>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-5">
              {/* Officer Avatar Square with corner Pencil badge */}
              <div className="relative w-24 h-24 rounded-2xl bg-[#EBF3FF] border border-[#DCE8FF] flex items-center justify-center shrink-0">
                <User className="w-12 h-12 text-[#3B82F6] fill-[#3B82F6]" />
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  title="Edit Officer Details"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#082F63] hover:bg-[#0756D9] text-white border-2 border-white flex items-center justify-center shadow-sm transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1 w-full">
                <div>
                  <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                    Officer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    disabled={!editing}
                    value={form.officerName || ""}
                    onChange={(e) => setForm({ ...form, officerName: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                    Designation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    disabled={!editing}
                    value={form.officerDesignation || ""}
                    onChange={(e) => setForm({ ...form, officerDesignation: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                    Official Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#475569] absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      disabled={!editing}
                      value={form.officerEmail || ""}
                      onChange={(e) => setForm({ ...form, officerEmail: e.target.value })}
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#475569] absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      disabled={!editing}
                      value={form.officerMobile || ""}
                      onChange={(e) => setForm({ ...form, officerMobile: e.target.value })}
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 sm:max-w-[calc(50%-0.4375rem)]">
                  <label className="block text-[13px] font-semibold text-[#14233B] mb-1.5">
                    Alternate Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#475569] absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      disabled={!editing}
                      value={form.officerAlternateNumber || ""}
                      onChange={(e) => setForm({ ...form, officerAlternateNumber: e.target.value })}
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {editing && (
          <div className="lg:col-span-12 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="ph-btn-secondary px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ph-btn-primary px-5 py-2 text-xs"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
