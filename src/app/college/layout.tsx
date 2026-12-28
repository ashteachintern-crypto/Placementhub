"use client";

import React from "react";
import { PanelShell } from "@/components/layout/PanelShell";

export default function CollegeLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell role="college">{children}</PanelShell>;
}
