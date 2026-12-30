"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getAuthToken, setAuthToken } from "./api";

export type UserRole = "college" | "company" | "student";

export interface AuthUser {
  id: number;
  role: UserRole;
  email: string;
  mobile?: string;
  fullName: string;
  collegeId?: number | null;
  companyId?: number | null;
  studentId?: number | null;
  profile?: any;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loginWithSession: (token: string, user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleHomePath(role: UserRole): string {
  if (role === "college") return "/college/companies";
  if (role === "company") return "/company/colleges";
  return "/student/college";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>("/auth/me");
      setUser(me);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginWithSession = useCallback(
    (token: string, nextUser: AuthUser) => {
      setAuthToken(token);
      setUser(nextUser);
      router.push(roleHomePath(nextUser.role));
    },
    [router]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    router.push("/");
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, loading, loginWithSession, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
