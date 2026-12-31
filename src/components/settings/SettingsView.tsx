"use client";

import React, { useState } from "react";
import { Settings, Lock, Bell, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth, UserRole } from "@/lib/auth-context";
import { useToast } from "@/components/ui";

export function SettingsView({ role }: { role: UserRole }) {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const initialNotifs = user?.profile?.notification_settings || {
    emailAlerts: true,
    messengerAlerts: true,
    meetingReminders: true,
  };
  const [notifs, setNotifs] = useState<Record<string, boolean>>(initialNotifs);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const saveNotifications = async () => {
    setSaving(true);
    try {
      const endpoint =
        role === "college"
          ? "/college/settings"
          : role === "company"
          ? "/company/settings"
          : "/student/settings";
      await apiFetch(endpoint, {
        method: "PUT",
        body: JSON.stringify({ notificationSettings: notifs }),
      });
      await refreshUser();
      toast("Notification preferences saved!");
    } catch (err: any) {
      toast(err.message || "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: any) {
      toast(err.message || "Password change failed", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="ph-breadcrumb capitalize">{role} Panel / Settings</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Settings className="w-6 h-6 text-[#0756D9]" />
          <h1 className="ph-page-title">Account &amp; Panel Settings</h1>
        </div>
        <p className="text-[14px] text-[#64748B] mt-1">Manage notifications, security, and platform preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ph-card p-6 space-y-4">
          <div className="flex items-center gap-2 ph-card-title">
            <Bell className="w-5 h-5 text-[#0756D9]" /> Notification Preferences
          </div>
          <div className="space-y-3 text-[13px]">
            {Object.entries(notifs).map(([k, val]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-[10px] border border-[#D8E3F0] cursor-pointer hover:bg-[#EAF3FF]/40 transition-colors">
                <span className="font-medium text-[#14233B] capitalize">{k.replace(/([A-Z])/g, " $1")}</span>
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => setNotifs({ ...notifs, [k]: e.target.checked })}
                />
              </label>
            ))}
          </div>
          <button
            disabled={saving}
            onClick={saveNotifications}
            className="ph-btn-primary px-4 py-2"
          >
            Save Preferences
          </button>
        </div>

        <form onSubmit={changePassword} className="ph-card p-6 space-y-4">
          <div className="flex items-center gap-2 ph-card-title">
            <Lock className="w-5 h-5 text-[#0756D9]" /> Security &amp; Password
          </div>
          <div>
            <label className="ph-label">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="ph-input"
            />
          </div>
          <div>
            <label className="ph-label">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="ph-input"
            />
          </div>
          <button type="submit" className="ph-btn-primary px-4 py-2">
            Update Password
          </button>
          <div className="pt-3 border-t border-[#D8E3F0] flex items-center gap-2 text-[12px] font-medium text-[#64748B]">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" /> Authenticated via PostgreSQL + JWT
          </div>
        </form>
      </div>
    </div>
  );
}
