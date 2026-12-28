"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  X,
  User,
  Building2,
  Users,
  Layers,
  Video,
  MessageSquare,
  Star,
  BarChart3,
  Settings,
  Briefcase,
  FileText,
  CalendarClock,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const NAV_CONFIG: Record<UserRole, { title: string; items: NavItem[] }> = {
  college: {
    title: "COLLEGE PANEL",
    items: [
      { label: "My Profile", href: "/college/profile", icon: <User className="w-4 h-4" /> },
      { label: "Student Management", href: "/college/students", icon: <Users className="w-4 h-4" /> },
      { label: "Department Management", href: "/college/departments", icon: <Layers className="w-4 h-4" /> },
      { label: "Company Management", href: "/college/companies", icon: <Building2 className="w-4 h-4" /> },
      { label: "Meetings", href: "/college/meetings", icon: <Video className="w-4 h-4" /> },
      { label: "Messenger", href: "/college/messenger", icon: <MessageSquare className="w-4 h-4" /> },
      { label: "Feedback", href: "/college/feedback", icon: <Star className="w-4 h-4" /> },
      { label: "Reports", href: "/college/reports", icon: <BarChart3 className="w-4 h-4" /> },
      { label: "Settings", href: "/college/settings", icon: <Settings className="w-4 h-4" /> },
    ],
  },
  company: {
    title: "COMPANY PANEL",
    items: [
      { label: "My Profile", href: "/company/profile", icon: <User className="w-4 h-4" /> },
      { label: "College Management", href: "/company/colleges", icon: <Building2 className="w-4 h-4" /> },
      // Placement Requests intentionally removed from Company sidebar per user PDF markup
      { label: "Applications", href: "/company/applications", icon: <ClipboardList className="w-4 h-4" /> },
      { label: "Resume Bank / Talent Pool", href: "/company/talent-pool", icon: <FileText className="w-4 h-4" /> },
      { label: "Interview Management", href: "/company/interviews", icon: <CalendarClock className="w-4 h-4" /> },
      { label: "Messenger", href: "/company/messenger", icon: <MessageSquare className="w-4 h-4" /> },
      { label: "Meetings", href: "/company/meetings", icon: <Video className="w-4 h-4" /> },
      { label: "Feedback", href: "/company/feedback", icon: <Star className="w-4 h-4" /> },
      { label: "Reports", href: "/company/reports", icon: <BarChart3 className="w-4 h-4" /> },
      { label: "Settings", href: "/company/settings", icon: <Settings className="w-4 h-4" /> },
    ],
  },
  student: {
    title: "STUDENT PANEL",
    items: [
      { label: "My Profile", href: "/student/profile", icon: <User className="w-4 h-4" /> },
      { label: "My CV", href: "/student/cv", icon: <FileText className="w-4 h-4" /> },
      { label: "College / Institute", href: "/student/college", icon: <Building2 className="w-4 h-4" /> },
      { label: "Job Portal", href: "/student/jobs", icon: <Briefcase className="w-4 h-4" /> },
      { label: "My Applications", href: "/student/applications", icon: <Layers className="w-4 h-4" /> },
      { label: "Meetings", href: "/student/meetings", icon: <Video className="w-4 h-4" /> },
      { label: "Messages", href: "/student/messages", icon: <MessageSquare className="w-4 h-4" /> },
      { label: "Feedback", href: "/student/feedback", icon: <Star className="w-4 h-4" /> },
      { label: "Settings", href: "/student/settings", icon: <Settings className="w-4 h-4" /> },
    ],
  },
};

export function PanelShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const { user, loading, logout, demoLogin } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    } else if (!loading && user && user.role !== role) {
      router.push(
        user.role === "college"
          ? "/college/companies"
          : user.role === "company"
          ? "/company/colleges"
          : "/student/college"
      );
    }
  }, [loading, user, role, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ notifications: any[]; unreadCount: number }>("/notifications")
      .then((res) => {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
  }, [user, pathname]);

  const markAllRead = async () => {
    await apiFetch("/notifications/mark-read", { method: "POST", body: JSON.stringify({}) }).catch(() => {});
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  if (loading || !user || user.role !== role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white animate-pulse">
            <GraduationCap className="w-6 h-6" />
          </div>
          <p className="text-sm text-slate-500 font-medium">Loading Placement Hub...</p>
        </div>
      </div>
    );
  }

  const nav = NAV_CONFIG[role];
  const displayTitle =
    role === "college"
      ? user.profile?.college_name || user.fullName
      : role === "company"
      ? user.profile?.company_name || user.fullName
      : user.profile?.full_name || user.fullName;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      {/* Top Navy Bar */}
      <header className="no-print h-16 bg-gradient-to-r from-[#0C2244] via-[#122D58] to-[#17396D] text-white px-4 lg:px-6 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link href={nav.items[0].href} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-inner">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold tracking-wide text-sm leading-tight">PLACEMENT HUB</div>
              <div className="text-[11px] text-blue-200/80 leading-tight">Placement Management System</div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick View Switcher for Easy Demo */}
          <div className="hidden md:flex items-center bg-white/10 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => demoLogin("college")}
              className={`px-2.5 py-1 rounded-md transition ${
                role === "college" ? "bg-blue-600 text-white font-semibold" : "text-blue-100 hover:text-white"
              }`}
            >
              College
            </button>
            <button
              onClick={() => demoLogin("company")}
              className={`px-2.5 py-1 rounded-md transition ${
                role === "company" ? "bg-blue-600 text-white font-semibold" : "text-blue-100 hover:text-white"
              }`}
            >
              Company
            </button>
            <button
              onClick={() => demoLogin("student")}
              className={`px-2.5 py-1 rounded-md transition ${
                role === "student" ? "bg-blue-600 text-white font-semibold" : "text-blue-100 hover:text-white"
              }`}
            >
              Student
            </button>
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                setAccountOpen(false);
              }}
              className="relative p-2 rounded-full hover:bg-white/10 transition"
            >
              <Bell className="w-5 h-5 text-blue-100" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-sm">Notifications</span>
                  <button onClick={markAllRead} className="text-xs text-blue-600 hover:underline font-medium">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-xs text-slate-400 text-center">No notifications yet.</div>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link_url || "#"}
                        onClick={() => setNotifOpen(false)}
                        className={`block px-4 py-3 hover:bg-slate-50 transition ${!n.is_read ? "bg-blue-50/40" : ""}`}
                      >
                        <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Account Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setAccountOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full hover:bg-white/10 transition"
            >
              <div className="w-7 h-7 rounded-full bg-white text-[#0E264A] font-bold text-xs flex items-center justify-center">
                {displayTitle.slice(0, 1).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-sm font-medium max-w-[190px] truncate">{displayTitle}</span>
              <ChevronDown className="w-4 h-4 text-blue-200" />
            </button>
            {accountOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 py-1">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <div className="text-xs font-semibold text-slate-900 truncate">{displayTitle}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                </div>
                <Link
                  href={nav.items[0].href}
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <User className="w-3.5 h-3.5" /> My Profile
                </Link>
                <button
                  onClick={() => {
                    setAccountOpen(false);
                    demoLogin("student_unconnected");
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs text-blue-700 hover:bg-blue-50 text-left"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Demo: Unconnected Student
                </button>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 text-left border-t border-slate-100 mt-1"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <aside
          className={`no-print fixed lg:static inset-y-0 left-0 top-16 z-30 w-64 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="px-5 pt-5 pb-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">{nav.title}</span>
          </div>
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {nav.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-[#EBF3FF] text-[#1D4ED8] font-semibold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className={active ? "text-[#1D4ED8]" : "text-slate-400"}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Backdrop on mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/30 z-20 lg:hidden"
          />
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
