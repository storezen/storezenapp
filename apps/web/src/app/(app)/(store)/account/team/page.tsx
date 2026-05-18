"use client";

import { useState, useEffect } from "react";
import { Users, UserPlus, Shield, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Member {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  joinedAt: string | null;
}

const ROLE_BADGES: Record<string, { label: string; icon: any; color: string }> = {
  owner: { label: "Owner", icon: ShieldCheck, color: "text-emerald-700 bg-emerald-50" },
  admin: { label: "Admin", icon: ShieldAlert, color: "text-violet-700 bg-violet-50" },
  manager: { label: "Manager", icon: Shield, color: "text-blue-700 bg-blue-50" },
  viewer: { label: "Viewer", icon: Shield, color: "text-zinc-700 bg-zinc-50" },
};

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("manager");
  const [error, setError] = useState("");

  const fetchMembers = () => {
    authFetch("/team")
      .then((r: unknown) => setMembers((r as { members: Member[] }).members ?? []))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchMembers(); }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await authFetch("/team/invite", {
        method: "POST", body: JSON.stringify({ email, role }),
      });
      setEmail("");
      setShowInvite(false);
      fetchMembers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to invite");
    }
  }

  async function handleRemove(id: string) {
    if (!confirm("Remove this team member?")) return;
    try {
      await authFetch(`/team/${id}`, { method: "DELETE" });
      fetchMembers();
    } catch {}
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Team</h1>
          <p className="text-sm text-zinc-500">{members.length} member{members.length !== 1 ? "s" : ""}</p>
        </div>
        <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowInvite(true)}>
          <UserPlus className="h-3.5 w-3.5" />
          Invite
        </Button>
      </div>

      {showInvite && (
        <form onSubmit={handleInvite} className="mb-6 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
          <p className="text-sm font-semibold text-zinc-900">Invite team member</p>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <Input placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm">
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="viewer">Viewer</option>
          </select>
          <div className="flex gap-2">
            <Button type="submit" size="sm">Send invite</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowInvite(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 bg-zinc-100 rounded-xl animate-pulse" />)}
        </div>
      ) : members.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Users className="h-10 w-10 text-zinc-300 mb-3" />
          <p className="text-sm text-zinc-500">No team members yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((m) => {
            const badge = ROLE_BADGES[m.role] ?? ROLE_BADGES.viewer;
            const BadgeIcon = badge.icon;
            return (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-white p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900 truncate">{m.name || "Unknown"}</p>
                  <p className="text-xs text-zinc-400 truncate">{m.email}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.color}`}>
                    <BadgeIcon className="h-3 w-3" />
                    {badge.label}
                  </span>
                  {m.role !== "owner" && (
                    <button onClick={() => handleRemove(m.id)} className="text-zinc-300 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
