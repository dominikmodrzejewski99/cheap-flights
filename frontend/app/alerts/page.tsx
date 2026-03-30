"use client";

import { useEffect, useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
      <div className="space-y-6">
        <h1 className="text-2xl font-bold font-mono">Alerty</h1>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-[#111118] rounded-xl p-5 border border-white/6 animate-pulse h-24" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-mono">Alerty</h1>
        <AlertForm onCreated={loadAlerts} />
      </div>

      {alerts.length === 0 ? (
        <div className="bg-[#111118] rounded-xl p-12 border border-white/6 text-center">
          <Bell className="w-12 h-12 text-[#64748B] mx-auto mb-4" />
          <p className="text-[#64748B]">Brak alertów. Dodaj pierwszy alert cenowy.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-[#111118] rounded-xl p-5 border border-white/6 flex items-center justify-between transition-all duration-150 hover:border-white/10"
            >
              <div className="flex items-center gap-4">
                <Switch
                  checked={alert.is_active}
                  onCheckedChange={() => handleToggle(alert.id)}
                  className="cursor-pointer"
                />
                <div>
                  <div className="font-mono font-semibold">
                    {alert.origin} → {alert.destination}
                  </div>
                  <div className="text-sm text-[#64748B]">
                    Max: {alert.max_price.toLocaleString("pl-PL")} PLN
                    {alert.last_triggered_at && (
                      <span className="ml-2">
                        • Ostatnio: {new Date(alert.last_triggered_at).toLocaleDateString("pl-PL")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={alert.is_active ? "default" : "secondary"} className={alert.is_active ? "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20" : ""}>
                  {alert.is_active ? "Aktywny" : "Wyłączony"}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(alert.id)}
                  className="text-[#64748B] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
