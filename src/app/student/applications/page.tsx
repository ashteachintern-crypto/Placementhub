"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Calendar, MapPin, Video } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CollegeGateCard, StatusBadge, useToast } from "@/components/ui";

export default function StudentApplicationsPage() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);
  const [connected, setConnected] = useState(true);
  const [latestJoinRequest, setLatestJoinRequest] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/student/applications")
      .then((res) => {
        setConnected(Boolean(res.connected));
        setLatestJoinRequest(res.latestJoinRequest || null);
        setApplications(res.applications || []);
        setSchedules(res.publishedSchedules || []);
      })
      .catch((e) => toast(e.message || "Failed to load applications", "error"))
      .finally(() => setLoaded(true));
  }, [toast]);

  if (!loaded) return <div className="p-8 text-sm text-slate-400">Loading applications...</div>;

  if (!connected) {
    return (
      <div className="space-y-6">
        <div>
          <div className="ph-breadcrumb">Student Panel / My Applications</div>
          <h1 className="ph-page-title mt-1">My Applications &amp; Schedules</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Track your job applications and view test/interview schedules published by your college.
          </p>
        </div>
        <CollegeGateCard latestJoinRequest={latestJoinRequest} featureLabel="your applications and interview schedules" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="ph-breadcrumb">Student Panel / My Applications</div>
        <div className="flex items-center gap-2.5 mt-1">
          <Layers className="w-6 h-6 text-[#0756D9]" />
          <h1 className="ph-page-title">My Applications &amp; Schedules</h1>
        </div>
        <p className="text-[14px] text-[#64748B] mt-1">
          Track your job applications and view test/interview schedules published by your college.
        </p>
      </div>

      {/* Applications Table */}
      <div className="ph-card p-4 sm:p-5 space-y-4">
        <h2 className="ph-section-title">Submitted Applications ({applications.length})</h2>
        <div className="ph-table-container">
          <table className="ph-table min-w-[600px]">
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Package</th>
                <th>Applied On</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#64748B]">
                    No applications yet. Apply to placement opportunities in{" "}
                    <Link href="/student/college" className="text-[#0756D9] font-semibold hover:underline">
                      College / Institute
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                applications.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-3 font-semibold text-[#14233B]">{a.company_name}</td>
                    <td className="py-3 px-3">{a.role_applied}</td>
                    <td className="py-3 px-3">{a.offer_package || a.package_ctc}</td>
                    <td className="py-3 px-3">{new Date(a.applied_on).toLocaleDateString("en-GB")}</td>
                    <td className="py-3 px-3"><StatusBadge status={a.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Published Tests & Interview Schedules (Directly from College "Publish to Students"!) */}
      <div className="bg-white rounded-2xl border border-[#D8E3F0] shadow-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#14233B]">
            <Calendar className="w-4 h-4 text-[#0756D9]" />
            Published Tests &amp; Interview Schedules ({schedules.length})
          </div>
          <span className="text-xs text-[#64748B]">Published by your College Placement Cell</span>
        </div>

        <div className="space-y-2.5">
          {schedules.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No test or interview schedules published to students yet.</p>
          ) : (
            schedules.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-[#D8E3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-sm text-[#14233B]">{s.company_name} – {s.round_title}</div>
                  <div className="text-slate-600 mt-0.5">
                    {new Date(s.scheduled_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} • {s.start_time}
                  </div>
                  <div className="text-[#64748B] flex items-center gap-1 mt-1">
                    {s.mode === "Online" ? <Video className="w-3.5 h-3.5 text-[#0756D9]" /> : <MapPin className="w-3.5 h-3.5 text-slate-400" />}
                    {s.location_or_venue}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.mode} />
                  {s.meeting_id && (
                    <Link href={`/meeting/${s.meeting_id}`} className="px-3.5 py-1.5 rounded-lg bg-[#0756D9] text-white font-semibold inline-flex items-center gap-1">
                      <Video className="w-3.5 h-3.5" /> Join Room
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
