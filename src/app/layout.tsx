import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: "Placement Hub – Unified Campus Placement Management System",
  description:
    "Unified placement platform connecting Colleges, Companies, and Students with built-in meetings, messenger, CV builder, and analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
