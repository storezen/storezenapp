"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Globe, Bell, Shield, CreditCard, Save, CheckCircle2, AlertTriangle, Store, Users, TrendingUp, Package, Zap
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";

const TABS = [
  { key: "platform", label: "Platform", icon: Globe },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "security", label: "Security", icon: Shield },
  { key: "payments", label: "Payments", icon: CreditCard },
];

type PlatformSettings = {
  platformName: string;
  platformEmail: string;
  platformPhone: string;
  maintenanceMode: boolean;
  allowNewStores: boolean;
  defaultCurrency: string;
  platformFeePercent: number;
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 rounded-full transition-colors",
        checked ? "bg-emerald-500" : "bg-zinc-700",
      )}
    >
      <motion.div
        animate={{ x: checked ? 20 : 2 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="absolute top-1 h-4 w-4 rounded-full bg-zinc-200 shadow-sm"
      />
    </button>
  );
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("platform");
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  const [platformName, setPlatformName] = useState("Storezen");
  const [platformEmail, setPlatformEmail] = useState("admin@storezen.pk");
  const [platformPhone, setPlatformPhone] = useState("03001234567");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [allowNewStores, setAllowNewStores] = useState(true);
  const [defaultCurrency, setDefaultCurrency] = useState("PKR");
  const [platformFee, setPlatformFee] = useState(10);

  const [notifNewStore, setNotifNewStore] = useState(true);
  const [notifNewUser, setNotifNewUser] = useState(true);
  const [notifLargeOrder, setNotifLargeOrder] = useState(true);
  const [notifSystemAlerts, setNotifSystemAlerts] = useState(true);
  const [notifWeeklyReport, setNotifWeeklyReport] = useState(false);

  useEffect(() => {
    authFetch("/admin/settings")
      .then((data) => {
        const settings = data as PlatformSettings;
        if (settings.platformName) setPlatformName(settings.platformName);
        if (settings.platformEmail) setPlatformEmail(settings.platformEmail);
        if (settings.maintenanceMode !== undefined) setMaintenanceMode(settings.maintenanceMode);
        if (settings.allowNewStores !== undefined) setAllowNewStores(settings.allowNewStores);
        if (settings.platformFeePercent) setPlatformFee(settings.platformFeePercent);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await authFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ platformName, platformEmail, platformPhone, maintenanceMode, allowNewStores, defaultCurrency, platformFeePercent: platformFee }),
      });
      setSaved(true);
      toast.success("Settings saved");
      setTimeout(() => setSaved(false), 2000);
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-500 border-t-transparent" />
      </div>
    );
  }

  const Section = ({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h2 className="text-base font-bold text-zinc-100">{title}</h2>
      <p className="mt-0.5 text-xs text-zinc-500">{desc}</p>
      <div className="mt-5 space-y-4">{children}</div>
    </motion.div>
  );

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
      <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</label>
      {children}
    </div>
  );

  const ToggleRow = ({ label, desc, checked, onChange, icon: Icon }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void; icon: React.ElementType }) => (
    <div className="flex items-center justify-between py-3 border-b border-zinc-800 last:border-0">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-400">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-200">{label}</p>
          <p className="text-xs text-zinc-500">{desc}</p>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">Settings</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Platform-wide configuration and preferences</p>
        </div>
        <Button size="md" onClick={handleSave} disabled={saving} className="h-11 gap-2 rounded-xl font-bold">
          {saving ? (
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
              Saving...
            </span>
          ) : saved ? (
            <><CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />Saved!</>
          ) : (
            <><Save className="h-4 w-4" strokeWidth={2.5} />Save Changes</>
          )}
        </Button>
      </div>

      {maintenanceMode && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
          <AlertTriangle className="h-5 w-5 text-amber-400" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-300">Maintenance Mode Active</p>
            <p className="text-xs text-amber-400/70">Customers and merchants cannot access the platform</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => setMaintenanceMode(false)} className="border-zinc-700 text-zinc-400">Disable</Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[200px,1fr]">
        <div className="space-y-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                activeTab === key ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-5">
          {activeTab === "platform" && (
            <>
              <Section title="Platform Information" desc="Basic platform details shown across the site">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Platform Name">
                    <Input className="mt-1.5 h-11 rounded-xl bg-zinc-800 border-zinc-700 text-zinc-300" value={platformName} onChange={(e) => setPlatformName(e.target.value)} />
                  </Field>
                  <Field label="Support Email">
                    <Input className="mt-1.5 h-11 rounded-xl bg-zinc-800 border-zinc-700 text-zinc-300" type="email" value={platformEmail} onChange={(e) => setPlatformEmail(e.target.value)} />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Support Phone">
                    <Input className="mt-1.5 h-11 rounded-xl bg-zinc-800 border-zinc-700 text-zinc-300" value={platformPhone} onChange={(e) => setPlatformPhone(e.target.value)} />
                  </Field>
                  <Field label="Default Currency">
                    <select className="mt-1.5 h-11 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-300"
                      value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)}>
                      <option value="PKR">PKR - Pakistani Rupee</option>
                      <option value="USD">USD - US Dollar</option>
                      <option value="INR">INR - Indian Rupee</option>
                    </select>
                  </Field>
                </div>
              </Section>

              <Section title="Platform Configuration" desc="Control platform-wide features and behavior">
                <div className="flex items-center justify-between py-3 border-b border-zinc-800">
                  <div>
                    <p className="text-sm font-medium text-zinc-200">Maintenance Mode</p>
                    <p className="text-xs text-zinc-500">Disable platform access for all users</p>
                  </div>
                  <Toggle checked={maintenanceMode} onChange={setMaintenanceMode} />
                </div>
                <div className="flex items-center justify-between py-3 border-b border-zinc-800">
                  <div>
                    <p className="text-sm font-medium text-zinc-200">Allow New Stores</p>
                    <p className="text-xs text-zinc-500">Enable new merchant registrations</p>
                  </div>
                  <Toggle checked={allowNewStores} onChange={setAllowNewStores} />
                </div>
                <div className="py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-sm font-medium text-zinc-200">Platform Fee (%)</p>
                      <p className="text-xs text-zinc-500">Commission on each transaction</p>
                    </div>
                    <span className="text-lg font-bold text-emerald-400">{platformFee}%</span>
                  </div>
                  <input type="range" min="0" max="20" value={platformFee} onChange={(e) => setPlatformFee(Number(e.target.value))} className="w-full accent-emerald-500" />
                  <div className="flex justify-between text-[10px] text-zinc-600 mt-1"><span>0%</span><span>20%</span></div>
                </div>
              </Section>
            </>
          )}

          {activeTab === "notifications" && (
            <Section title="Notification Preferences" desc="Control what notifications you receive">
              <ToggleRow label="New Store Approval" desc="When a new store requests approval" checked={notifNewStore} onChange={setNotifNewStore} icon={Store} />
              <ToggleRow label="New User Signup" desc="When a new user registers" checked={notifNewUser} onChange={setNotifNewUser} icon={Users} />
              <ToggleRow label="Large Orders" desc="Orders above PKR 50,000" checked={notifLargeOrder} onChange={setNotifLargeOrder} icon={TrendingUp} />
              <ToggleRow label="System Alerts" desc="Critical platform issues and warnings" checked={notifSystemAlerts} onChange={setNotifSystemAlerts} icon={AlertTriangle} />
              <ToggleRow label="Weekly Report" desc="Summary of platform performance" checked={notifWeeklyReport} onChange={setNotifWeeklyReport} icon={Package} />
            </Section>
          )}

          {activeTab === "security" && (
            <Section title="Security Settings" desc="Platform security and access controls">
              <div className="flex items-center justify-between py-3 border-b border-zinc-800">
                <div>
                  <p className="text-sm font-medium text-zinc-200">Two-Factor Authentication</p>
                  <p className="text-xs text-zinc-500">Require 2FA for admin accounts</p>
                </div>
                <Toggle checked={true} onChange={() => {}} />
              </div>
              <div className="flex items-center justify-between py-3 border-b border-zinc-800">
                <div>
                  <p className="text-sm font-medium text-zinc-200">Session Timeout</p>
                  <p className="text-xs text-zinc-500">Auto logout after inactivity</p>
                </div>
                <select className="h-9 rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-300">
                  <option>30 minutes</option><option>1 hour</option><option>4 hours</option><option>8 hours</option>
                </select>
              </div>
              <div className="py-3">
                <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Admin IP Whitelist</label>
                <textarea
                  className="mt-1.5 min-h-[80px] w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm text-zinc-300 outline-none transition-colors focus:border-zinc-600"
                  placeholder="Enter IP addresses (one per line)"
                />
                <p className="mt-1 text-[10px] text-zinc-600">Leave empty to allow all IPs</p>
              </div>
            </Section>
          )}

          {activeTab === "payments" && (
            <Section title="Payment Configuration" desc="Configure payment gateways for the platform">
              {[
                { name: "Cash on Delivery", enabled: true, desc: "Allow COD payments" },
                { name: "Bank Transfer", enabled: true, desc: "Direct bank transfers" },
                { name: "JazzCash", enabled: false, desc: "Mobile wallet integration" },
                { name: "EasyPaisa", enabled: false, desc: "Mobile wallet integration" },
                { name: "Stripe", enabled: false, desc: "International card payments" },
              ].map((gateway) => (
                <div key={gateway.name} className="flex items-center justify-between py-3 border-b border-zinc-800">
                  <div>
                    <p className="text-sm font-medium text-zinc-200">{gateway.name}</p>
                    <p className="text-xs text-zinc-500">{gateway.desc}</p>
                  </div>
                  <Toggle checked={gateway.enabled} onChange={() => {}} />
                </div>
              ))}
              <div className="mt-6 pt-4 border-t border-zinc-800">
                <Button variant="secondary" className="border-zinc-700 text-zinc-400">Configure Gateway Keys</Button>
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
