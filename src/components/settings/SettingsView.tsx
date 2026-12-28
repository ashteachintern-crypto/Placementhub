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
        <div className="text-xs font-medium text-slate-500 capitalize">{role} Panel / Settings</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Settings className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">Account &amp; Panel Settings</h1>
        </div>
        <p className="text-sm text-slate-500 mt-0.5">Manage notifications, security, and platform preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Bell className="w-5 h-5 text-blue-600" /> Notification Preferences
          </div>
          <div className="space-y-3 text-xs">
            {Object.entries(notifs).map(([k, val]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                <span className="font-medium text-slate-800 capitalize">{k.replace(/([A-Z])/g, " $1")}</span>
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
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            Save Preferences
          </button>
        </div>

        <form onSubmit={changePassword} className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Lock className="w-5 h-5 text-blue-600" /> Security &amp; Password
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
            Update Password
          </button>
          <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Authenticated via PostgreSQL + JWT
          </div>
        </form>
      </div>
    </div>
  );
}
