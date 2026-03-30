"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSettings, updateSettings } from "@/lib/api";
import { Save, Send } from "lucide-react";

const INTERVALS = [
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 godz." },
  { value: 120, label: "2 godz." },
  { value: 240, label: "4 godz." },
];

export default function SettingsPage() {
  const [form, setForm] = useState({
    smtp_host: "",
    smtp_port: 587,
    smtp_user: "",
    smtp_password: "",
    smtp_to: "",
    scan_interval_minutes: 60,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSettings()
      .then((s) => {
        setForm({
          smtp_host: s.smtp_host,
          smtp_port: s.smtp_port,
          smtp_user: s.smtp_user,
          smtp_password: "",
          smtp_to: s.smtp_to,
          scan_interval_minutes: s.scan_interval_minutes,
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    const data: Record<string, string | number> = { ...form };
    if (!form.smtp_password) delete data.smtp_password;
    await updateSettings(data);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleTestEmail() {
    // Save first, then the user can check their inbox
    await handleSave();
    alert("Ustawienia zapisane. Testowy email zostanie wysłany przy następnym skanowaniu.");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold font-mono">Ustawienia</h1>
        <div className="bg-[#111118] rounded-xl p-6 border border-white/6 animate-pulse h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold font-mono">Ustawienia</h1>

      <div className="bg-[#111118] rounded-xl p-6 border border-white/6 space-y-5">
        <h2 className="text-lg font-semibold font-mono">Konfiguracja SMTP</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-[#94A3B8] text-sm">Host SMTP</Label>
            <Input
              value={form.smtp_host}
              onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <Label className="text-[#94A3B8] text-sm">Port</Label>
            <Input
              type="number"
              value={form.smtp_port}
              onChange={(e) => setForm({ ...form, smtp_port: Number(e.target.value) })}
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <Label className="text-[#94A3B8] text-sm">Email nadawcy</Label>
            <Input
              value={form.smtp_user}
              onChange={(e) => setForm({ ...form, smtp_user: e.target.value })}
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
            />
          </div>
          <div>
            <Label className="text-[#94A3B8] text-sm">Hasło</Label>
            <Input
              type="password"
              value={form.smtp_password}
              onChange={(e) => setForm({ ...form, smtp_password: e.target.value })}
              placeholder="••••••••"
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
            />
          </div>
          <div className="md:col-span-2">
            <Label className="text-[#94A3B8] text-sm">Email odbiorcy</Label>
            <Input
              value={form.smtp_to}
              onChange={(e) => setForm({ ...form, smtp_to: e.target.value })}
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
            />
          </div>
        </div>
      </div>

      <div className="bg-[#111118] rounded-xl p-6 border border-white/6 space-y-4">
        <h2 className="text-lg font-semibold font-mono">Interwał skanowania</h2>
        <div className="flex flex-wrap gap-2">
          {INTERVALS.map((iv) => (
            <button
              key={iv.value}
              onClick={() => setForm({ ...form, scan_interval_minutes: iv.value })}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer ${
                form.scan_interval_minutes === iv.value
                  ? "bg-[#3B82F6] text-white"
                  : "bg-white/5 text-[#64748B] hover:text-[#E2E8F0]"
              }`}
            >
              {iv.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <Button onClick={handleSave} className="bg-[#3B82F6] hover:bg-[#2563EB] cursor-pointer" disabled={saving}>
          <Save className="w-4 h-4 mr-2" />
          {saved ? "Zapisano!" : saving ? "Zapisywanie..." : "Zapisz ustawienia"}
        </Button>
        <Button
          variant="outline"
          onClick={handleTestEmail}
          className="border-white/10 hover:bg-white/5 cursor-pointer"
        >
          <Send className="w-4 h-4 mr-2" /> Wyślij testowy email
        </Button>
      </div>
    </div>
  );
}
