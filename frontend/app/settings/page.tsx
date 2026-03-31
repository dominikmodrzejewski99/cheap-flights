"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSettings, updateSettings } from "@/lib/api";
import { Check } from "lucide-react";

const INTERVALS = [
  { value: 15, label: "15m" },
  { value: 30, label: "30m" },
  { value: 60, label: "1h" },
  { value: 120, label: "2h" },
  { value: 240, label: "4h" },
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
    await handleSave();
    alert("Ustawienia zapisane. Testowy email zostanie wyslany przy nastepnym skanowaniu.");
  }

  if (loading) {
    return (
      <div className="space-y-8 max-w-xl">
        <div className="h-5 w-32 bg-[#1e1e26] rounded animate-pulse" />
        <div className="h-80 bg-[#1e1e26] rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-xl">
      <div>
        <h1 className="text-lg font-semibold text-[#e4e4ec]">Ustawienia</h1>
        <p className="text-[13px] text-[#6b6b7b] mt-0.5">SMTP i interwaly skanowania</p>
      </div>

      <div className="space-y-5">
        <h2 className="text-[13px] font-medium text-[#6b6b7b] uppercase tracking-wider">SMTP</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Host</Label>
            <Input
              value={form.smtp_host}
              onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
              className="mt-1.5 bg-[#18181e] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
            />
          </div>
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Port</Label>
            <Input
              type="number"
              value={form.smtp_port}
              onChange={(e) => setForm({ ...form, smtp_port: Number(e.target.value) })}
              className="mt-1.5 bg-[#18181e] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
            />
          </div>
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Email nadawcy</Label>
            <Input
              value={form.smtp_user}
              onChange={(e) => setForm({ ...form, smtp_user: e.target.value })}
              className="mt-1.5 bg-[#18181e] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
            />
          </div>
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Haslo</Label>
            <Input
              type="password"
              value={form.smtp_password}
              onChange={(e) => setForm({ ...form, smtp_password: e.target.value })}
              placeholder="********"
              className="mt-1.5 bg-[#18181e] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
            />
          </div>
          <div className="md:col-span-2">
            <Label className="text-[12px] text-[#6b6b7b]">Email odbiorcy</Label>
            <Input
              value={form.smtp_to}
              onChange={(e) => setForm({ ...form, smtp_to: e.target.value })}
              className="mt-1.5 bg-[#18181e] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-[#232330] pt-8 space-y-4">
        <h2 className="text-[13px] font-medium text-[#6b6b7b] uppercase tracking-wider">Interwal skanowania</h2>
        <div className="flex gap-1.5">
          {INTERVALS.map((iv) => (
            <button
              key={iv.value}
              onClick={() => setForm({ ...form, scan_interval_minutes: iv.value })}
              className={`px-3 py-1.5 rounded text-[12px] font-medium transition-colors duration-100 cursor-pointer ${
                form.scan_interval_minutes === iv.value
                  ? "bg-[#e4e4ec] text-[#101014]"
                  : "text-[#6b6b7b] hover:text-[#b4b4be]"
              }`}
            >
              {iv.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[#232330] pt-6 flex gap-3">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-[#e4e4ec] text-[#101014] hover:bg-[#d1d1db] text-[13px] font-medium cursor-pointer h-9 px-4"
        >
          {saved ? <><Check className="w-3.5 h-3.5 mr-1.5" /> Zapisano</> : saving ? "Zapisywanie..." : "Zapisz"}
        </Button>
        <Button
          variant="outline"
          onClick={handleTestEmail}
          className="border-[#232330] text-[#b4b4be] hover:bg-[#1e1e26] text-[13px] cursor-pointer h-9 px-4"
        >
          Test email
        </Button>
      </div>
    </div>
  );
}
