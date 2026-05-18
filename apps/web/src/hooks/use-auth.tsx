"use client";

import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { apiFetch, setTokens, clearTokens, getToken } from "@/lib/api";
import type { User } from "@/types";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User | undefined>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; email?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    const token = getToken();
    if (!token) { setLoading(false); return null; }
    try {
      const res = await apiFetch("/auth/me");
      const u = (res as { user: User }).user;
      if (u) setUser(u);
      return u ?? null;
    } catch {
      clearTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen for forced logout/relogin (session expiry from api.ts)
  useEffect(() => {
    const doLogout = () => { clearTokens(); setUser(null); setLoading(false); };
    const doLogin = () => { setLoading(true); fetchUser(); };
    window.addEventListener("auth:logout", doLogout);
    window.addEventListener("auth:login", doLogin);
    return () => {
      window.removeEventListener("auth:logout", doLogout);
      window.removeEventListener("auth:login", doLogin);
    };
  }, [fetchUser]);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  async function login(email: string, password: string) {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
    const data = res as { token: string; refreshToken: string; user: User };
    if (data.token && data.refreshToken) setTokens(data.token, data.refreshToken);
    if (data.user) setUser(data.user);
    return data.user;
  }

  async function register(name: string, email: string, password: string) {
    const res = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
      skipAuth: true,
    });
    const data = res as { token: string; refreshToken: string; user: User };
    if (data.token && data.refreshToken) setTokens(data.token, data.refreshToken);
    if (data.user) setUser(data.user);
  }

  async function logout() {
    try {
      const token = getToken();
      if (token) {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
      }
    } catch { }
    clearTokens();
    setUser(null);
  }

  async function updateProfile(profileData: { name?: string; email?: string }) {
    const res = await apiFetch("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(profileData),
    });
    const apiData = res as { user: User };
    setUser(apiData.user);
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    await apiFetch("/auth/password/change", {
      method: "PUT",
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
