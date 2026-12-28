"use client";

import React from "react";
import { PanelShell } from "@/components/layout/PanelShell";

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell role="company">{children}</PanelShell>;
}
