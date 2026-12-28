"use client";

import React from "react";
import { PanelShell } from "@/components/layout/PanelShell";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell role="student">{children}</PanelShell>;
}
