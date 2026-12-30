"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CollegeRequestsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/college/companies");
  }, [router]);

  return (
    <div className="p-8 text-sm text-slate-400">
      Redirecting to Student &amp; Company Management...
    </div>
  );
}
