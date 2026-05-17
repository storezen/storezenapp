"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/types";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; email?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

const BASE = process.env.NEXT_PUBLIC_API_URL;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: try to restore session from localStorage token OR cookie
  useEffect(() => {
    async function init() {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await apiFetch("/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUser((res as { user: User }).user);
      } catch {
        localStorage.removeItem("token");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  async function login(email: string, password: string) {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
    const data = res as { token: string; user: User };
    if (data.token) localStorage.setItem("token", data.token);
    setUser(data.user);
  }

  async function register(name: string, email: string, password: string) {
    const res = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
      skipAuth: true,
    });
    const data = res as { token?: string; user?: User };
    if (data.token) localStorage.setItem("token", data.token);
    if (data.user) setUser(data.user);
  }

  async function logout() {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await fetch(`${BASE}/auth/logout`, {
          method: "POST",
          credentials: "include",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
      }
    } catch {
      // Best-effort — clear locally even if server call fails
    }
    localStorage.removeItem("token");
    setUser(null);
  }

  async function updateProfile(profileData: { name?: string; email?: string }) {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");
    const res = await apiFetch("/auth/profile", {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(profileData),
    });
    const apiData = res as { user: User };
    setUser(apiData.user);
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");
    await apiFetch("/auth/password/change", {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout, updateProfile, changePassword }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
