"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function StudentJobsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/student/college");
  }, [router]);

  return (
    <div className="p-8 text-sm text-slate-400">Redirecting to College / Institute...</div>
  );
}
