"use client";

import React, { useEffect, useState } from "react";
import { Layers, Plus, Edit3, Trash2, Users, Mail, Phone } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Modal, StatusBadge, useConfirm, useToast } from "@/components/ui";

export default function CollegeDepartmentsPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [departments, setDepartments] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "",
    code: "",
    degreeProgram: "",
    subAdminName: "",
    subAdminEmail: "",
    subAdminPhone: "",
    subAdminRole: "",
    totalStudents: 0,
  });

  const load = async () => {
    const res = await apiFetch<{ departments: any[] }>("/college/departments");
    setDepartments(res.departments || []);
  };

  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: "",
      code: "",
      degreeProgram: "",
      subAdminName: "",
      subAdminEmail: "",
      subAdminPhone: "",
      subAdminRole: "",
      totalStudents: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (d: any) => {
    setEditingId(d.id);
    setForm({
      name: d.name,
      code: d.code,
      degreeProgram: d.degree_program || "",
      subAdminName: d.sub_admin_name || "",
      subAdminEmail: d.sub_admin_email || "",
      subAdminPhone: d.sub_admin_phone || "",
      subAdminRole: d.sub_admin_role || "",
      totalStudents: d.total_students || 0,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/college/departments/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        toast("Department updated!");
      } else {
        await apiFetch("/college/departments", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast("Department & Sub-Admin added!");
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message || "Failed to save department", "error");
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "Delete Department?",
      message: "Are you sure you want to delete this department and sub-admin?",
      confirmText: "Yes, Delete",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await apiFetch(`/college/departments/${id}`, { method: "DELETE" });
      toast("Department removed");
      load();
    } catch (err: any) {
      toast(err.message || "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="ph-breadcrumb">College Panel / Sub Admin</div>
          <div className="flex items-center gap-2.5 mt-1">
            <Layers className="w-6 h-6 text-[#0756D9]" />
            <h1 className="ph-page-title">Departments &amp; Sub Admins</h1>
          </div>
          <p className="text-[14px] text-[#64748B] mt-1">
            Manage academic departments, student capacities, and placement coordinators.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="ph-btn-primary px-4 py-2"
        >
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((d) => (
          <div key={d.id} className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-[#DCEBFC]/60 text-[#0756D9] font-bold text-xs border border-blue-100">
                    {d.code}
                  </span>
                  <span className="text-xs text-[#64748B] font-medium">{d.degree_program}</span>
                </div>
                <StatusBadge status={d.status || "Active"} />
              </div>
              <h3 className="text-base font-bold text-[#14233B] mt-3">{d.name}</h3>
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-[#D8E3F0]/70 space-y-1.5 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">{d.sub_admin_name || "Unassigned Coordinator"}</div>
                <div className="text-[11px] text-[#64748B]">{d.sub_admin_role}</div>
                {d.sub_admin_email && (
                  <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {d.sub_admin_email}</div>
                )}
                {d.sub_admin_phone && (
                  <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {d.sub_admin_phone}</div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <Users className="w-4 h-4 text-[#0756D9]" />
                {d.connected_students ?? 0} connected / {d.total_students} seats
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openEdit(d)}
                  className="p-1.5 rounded-lg border border-[#D8E3F0] hover:bg-slate-50 text-slate-600"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(d.id)}
                  className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Department & Sub-Admin" : "Add Department & Sub-Admin"}
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Artificial Intelligence"
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Code *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g., AI"
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Program</label>
              <input
                value={form.degreeProgram}
                onChange={(e) => setForm({ ...form, degreeProgram: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Total Seats</label>
              <input
                type="number"
                value={form.totalStudents}
                onChange={(e) => setForm({ ...form, totalStudents: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sub-Admin Name</label>
              <input
                value={form.subAdminName}
                onChange={(e) => setForm({ ...form, subAdminName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sub-Admin Email</label>
              <input
                type="email"
                value={form.subAdminEmail}
                onChange={(e) => setForm({ ...form, subAdminEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Sub-Admin Phone</label>
              <input
                value={form.subAdminPhone}
                onChange={(e) => setForm({ ...form, subAdminPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E3F0]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#D8E3F0] font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0756D9] text-white font-semibold">
              Save Department
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
