"use client";

import { useEffect, useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { AlertForm } from "@/components/alert-form";
import { getAlerts, deleteAlert, toggleAlert } from "@/lib/api";
import type { Alert } from "@/lib/types";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  function loadAlerts() {
    getAlerts()
      .then(setAlerts)
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadAlerts(); }, []);

  async function handleToggle(id: number) {
    const updated = await toggleAlert(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
  }

  async function handleDelete(id: number) {
    await deleteAlert(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-5 w-24 bg-[#1e1e26] rounded animate-pulse" />
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 bg-[#1e1e26] rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#e4e4ec]">Alerty</h1>
          <p className="text-[13px] text-[#6b6b7b] mt-0.5">Powiadomienia o tanich lotach</p>
        </div>
        <AlertForm onCreated={loadAlerts} />
      </div>

      {alerts.length === 0 ? (
        <div className="py-16 text-center">
          <Bell className="w-8 h-8 text-[#4a4a5a] mx-auto mb-3" strokeWidth={1.5} />
          <p className="text-[13px] text-[#6b6b7b]">Brak alertow. Dodaj pierwszy alert cenowy.</p>
        </div>
      ) : (
        <div className="border border-[#232330] rounded-lg divide-y divide-[#232330]">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between px-5 py-4 hover:bg-[#1e1e26]/40 transition-colors duration-100"
            >
              <div className="flex items-center gap-4">
                <Switch
                  checked={alert.is_active}
                  onCheckedChange={() => handleToggle(alert.id)}
                  className="cursor-pointer"
                />
                <div>
                  <div className="font-mono text-[13px] font-semibold text-[#e4e4ec]">
                    {alert.origin} <span className="text-[#6b6b7b]">→</span> {alert.destination}
                  </div>
                  <div className="text-[12px] text-[#6b6b7b] mt-0.5">
                    max {alert.max_price.toLocaleString("pl-PL")} PLN
                    {alert.last_triggered_at && (
                      <span className="ml-2 text-[#4a4a5a]">
                        ostatnio {new Date(alert.last_triggered_at).toLocaleDateString("pl-PL")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-medium ${alert.is_active ? "text-[#16a34a]" : "text-[#4a4a5a]"}`}>
                  {alert.is_active ? "ON" : "OFF"}
                </span>
                <button
                  onClick={() => handleDelete(alert.id)}
                  className="p-1.5 rounded text-[#4a4a5a] hover:text-[#dc2626] transition-colors duration-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
