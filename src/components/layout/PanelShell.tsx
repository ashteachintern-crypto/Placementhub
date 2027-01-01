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
  FileText,
  CalendarClock,
  Lock,
} from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  requiresCollege?: boolean;
}

const NAV_CONFIG: Record<UserRole, { title: string; accountType: string; items: NavItem[] }> = {
  college: {
    title: "COLLEGE PANEL",
    accountType: "College Account",
    items: [
      { label: "My Profile", href: "/college/profile", icon: <User className="w-[18px] h-[18px]" /> },
      { label: "Student Management", href: "/college/students", icon: <Users className="w-[18px] h-[18px]" /> },
      { label: "Sub Admin", href: "/college/departments", icon: <Layers className="w-[18px] h-[18px]" /> },
      { label: "Company Management", href: "/college/companies", icon: <Building2 className="w-[18px] h-[18px]" /> },
      { label: "Meetings", href: "/college/meetings", icon: <Video className="w-[18px] h-[18px]" /> },
      { label: "Messenger", href: "/college/messenger", icon: <MessageSquare className="w-[18px] h-[18px]" /> },
      { label: "Feedback", href: "/college/feedback", icon: <Star className="w-[18px] h-[18px]" /> },
      { label: "Reports", href: "/college/reports", icon: <BarChart3 className="w-[18px] h-[18px]" /> },
      { label: "Settings", href: "/college/settings", icon: <Settings className="w-[18px] h-[18px]" /> },
    ],
  },
  company: {
    title: "COMPANY PANEL",
    accountType: "Company Account",
    items: [
      { label: "My Profile", href: "/company/profile", icon: <User className="w-[18px] h-[18px]" /> },
      { label: "College Management", href: "/company/colleges", icon: <Building2 className="w-[18px] h-[18px]" /> },
      // Placement Requests intentionally removed from Company sidebar per user PDF markup
      { label: "Resume Bank / Talent Pool", href: "/company/talent-pool", icon: <FileText className="w-[18px] h-[18px]" /> },
      { label: "Interview Management", href: "/company/interviews", icon: <CalendarClock className="w-[18px] h-[18px]" /> },
      { label: "Messenger", href: "/company/messenger", icon: <MessageSquare className="w-[18px] h-[18px]" /> },
      { label: "Meetings", href: "/company/meetings", icon: <Video className="w-[18px] h-[18px]" /> },
      { label: "Feedback", href: "/company/feedback", icon: <Star className="w-[18px] h-[18px]" /> },
      { label: "Reports", href: "/company/reports", icon: <BarChart3 className="w-[18px] h-[18px]" /> },
      { label: "Settings", href: "/company/settings", icon: <Settings className="w-[18px] h-[18px]" /> },
    ],
  },
  student: {
    title: "STUDENT PANEL",
    accountType: "Student Account",
    items: [
      { label: "My Profile", href: "/student/profile", icon: <User className="w-[18px] h-[18px]" /> },
      { label: "My CV", href: "/student/cv", icon: <FileText className="w-[18px] h-[18px]" /> },
      { label: "College / Institute", href: "/student/college", icon: <Building2 className="w-[18px] h-[18px]" /> },
      { label: "My Applications", href: "/student/applications", icon: <Layers className="w-[18px] h-[18px]" />, requiresCollege: true },
      { label: "Meetings", href: "/student/meetings", icon: <Video className="w-[18px] h-[18px]" />, requiresCollege: true },
      { label: "Messages", href: "/student/messages", icon: <MessageSquare className="w-[18px] h-[18px]" />, requiresCollege: true },
      { label: "Feedback", href: "/student/feedback", icon: <Star className="w-[18px] h-[18px]" />, requiresCollege: true },
      { label: "Settings", href: "/student/settings", icon: <Settings className="w-[18px] h-[18px]" /> },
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
  const { user, loading, logout } = useAuth();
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
      <div className="min-h-screen flex items-center justify-center bg-[#EAF3FF]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#0756D9] flex items-center justify-center text-white">
            <GraduationCap className="w-6 h-6" />
          </div>
          <p className="text-[14px] text-[#64748B] font-medium">Loading Placement Hub...</p>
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
  const profilePhoto =
    role === "college"
      ? user.profile?.banner_image_url
      : role === "company"
      ? user.profile?.logo_url
      : null;
  const studentNotConnected = role === "student" && !user.collegeId;

  return (
    <div className="min-h-screen flex flex-col bg-[#EAF3FF] text-[#14233B]">
      {/* Top Navy Bar */}
      <header className="no-print h-[66px] sm:h-[70px] bg-[#082F63] text-white px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sticky top-0 z-40 shadow-sm border-b border-white/10">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden p-1.5 sm:p-2 -ml-1 rounded-[8px] hover:bg-white/10 transition-colors shrink-0"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link href={nav.items[0].href} className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] bg-[#0756D9] flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold tracking-wide text-[13.5px] sm:text-[15px] text-white leading-tight truncate">PLACEMENT HUB</div>
              <div className="text-[10.5px] sm:text-[12px] text-[#DCEBFC]/85 font-normal leading-tight truncate">
                Placement Management System
              </div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                setAccountOpen(false);
              }}
              className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-[#DCEBFC]" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#DC2626] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-24px))] bg-white text-[#14233B] rounded-[14px] shadow-xl border border-[#D8E3F0] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#D8E3F0] flex items-center justify-between">
                  <span className="font-semibold text-[14px] text-[#14233B]">Notifications</span>
                  <button onClick={markAllRead} className="text-[12px] text-[#0756D9] hover:underline font-semibold">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#D8E3F0]/70">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-[13px] text-[#64748B] text-center">No notifications yet.</div>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link_url || "#"}
                        onClick={() => setNotifOpen(false)}
                        className={`block px-4 py-3 hover:bg-[#EAF3FF]/60 transition-colors ${!n.is_read ? "bg-[#DCEBFC]/40" : ""}`}
                      >
                        <div className="text-[13px] font-semibold text-[#14233B]">{n.title}</div>
                        <div className="text-[12px] text-[#64748B] mt-0.5 line-clamp-2">{n.message}</div>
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
              className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={displayTitle}
                  className="w-8 h-8 rounded-full object-cover border border-white/30 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#DCEBFC] text-[#082F63] font-bold text-xs flex items-center justify-center shrink-0">
                  {displayTitle.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="hidden sm:inline text-[14px] font-semibold text-white max-w-[190px] truncate">{displayTitle}</span>
              <ChevronDown className="w-4 h-4 text-[#DCEBFC]" />
            </button>
            {accountOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white text-[#14233B] rounded-[14px] shadow-xl border border-[#D8E3F0] overflow-hidden z-50 py-1">
                <div className="px-4 py-2.5 border-b border-[#D8E3F0]">
                  <div className="text-[13px] font-semibold text-[#14233B] truncate">{displayTitle}</div>
                  <div className="text-[12px] text-[#64748B] truncate">{user.email}</div>
                </div>
                <Link
                  href={nav.items[0].href}
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-[#14233B] hover:bg-[#EAF3FF]/70"
                >
                  <User className="w-4 h-4 text-[#0756D9]" /> My Profile
                </Link>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-[#DC2626] hover:bg-red-50 text-left border-t border-[#D8E3F0] mt-1"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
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
          className={`no-print fixed lg:static inset-y-0 left-0 top-0 z-50 lg:z-auto w-[255px] bg-white border-r border-[#D8E3F0] flex flex-col transition-transform duration-200 shrink-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="lg:hidden h-[70px] px-4 border-b border-white/10 flex items-center justify-between bg-[#082F63] text-white">
            <span className="font-bold text-[15px] tracking-wide">PLACEMENT HUB</span>
            <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-[8px] hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-5 pt-5 pb-2">
            <span className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase">{nav.title}</span>
          </div>
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {nav.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const locked = Boolean(studentNotConnected && item.requiresCollege);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[10px] text-[14.5px] font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-[#DCEBFC] text-[#0756D9]"
                      : "text-[#14233B] hover:bg-[#EAF3FF] hover:text-[#0756D9]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={`shrink-0 transition-colors ${active ? "text-[#0756D9]" : "text-[#64748B] group-hover:text-[#0756D9]"}`}>{item.icon}</span>
                    <span className="leading-snug">{item.label}</span>
                  </span>
                  {locked && <Lock className="w-3.5 h-3.5 text-[#64748B]/60 shrink-0" />}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Backdrop on mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-[#14233B]/40 z-20 lg:hidden"
          />
        )}

        {/* Content Area */}
        <main className="ph-panel-main flex-1 min-w-0 px-3.5 py-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
