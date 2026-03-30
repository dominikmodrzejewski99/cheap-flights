"use client";

import { useEffect, useState } from "react";
import { RouteCard } from "@/components/route-card";
import { getAirports, toggleAirport, getSettings, updateSettings } from "@/lib/api";
import { Switch } from "@/components/ui/switch";
import type { Airport } from "@/lib/types";
import { REGIONS } from "@/lib/constants";

export default function RoutesPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [excludeME, setExcludeME] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getAirports().catch(() => []),
      getSettings().catch(() => null),
    ]).then(([a, s]) => {
      setAirports(a);
      if (s) setExcludeME(s.exclude_middle_east);
      setLoading(false);
    });
  }, []);

  async function handleToggle(iataCode: string) {
    const updated = await toggleAirport(iataCode);
    setAirports((prev) => prev.map((a) => (a.iata_code === iataCode ? updated : a)));
  }

  async function handleMEToggle(checked: boolean) {
    setExcludeME(checked);
    await updateSettings({ exclude_middle_east: checked });
  }

  const grouped = airports
    .filter((a) => a.region !== "destination")
    .reduce<Record<string, Airport[]>>((acc, a) => {
      (acc[a.region] ??= []).push(a);
      return acc;
    }, {});

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold font-mono">Trasy</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#111118] rounded-xl p-5 border border-white/6 animate-pulse h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold font-mono">Trasy</h1>

      <div className="bg-[#111118] rounded-xl p-5 border border-white/6 flex items-center justify-between">
        <div>
          <div className="font-medium">Filtr Bliski Wschód</div>
          <div className="text-sm text-[#64748B]">Ukryj loty z przesiadkami w DOH, DXB, AUH itp.</div>
        </div>
        <Switch checked={excludeME} onCheckedChange={handleMEToggle} className="cursor-pointer" />
      </div>

      {Object.entries(grouped).map(([region, regionAirports]) => (
        <div key={region}>
          <h2 className="text-lg font-semibold font-mono mb-3">
            {REGIONS[region as keyof typeof REGIONS] ?? region}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {regionAirports.map((airport) => (
              <RouteCard key={airport.iata_code} airport={airport} onToggle={handleToggle} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
