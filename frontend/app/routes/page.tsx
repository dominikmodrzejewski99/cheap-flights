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
      <div className="space-y-8">
        <div className="h-5 w-24 bg-[#1e1e26] rounded animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-[#1e1e26] rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-lg font-semibold text-[#e4e4ec]">Trasy</h1>
        <p className="text-[13px] text-[#6b6b7b] mt-0.5">Lotniska wylotu do skanowania</p>
      </div>

      <div className="flex items-center justify-between py-3 px-4 border border-[#232330] rounded-lg">
        <div>
          <div className="text-[13px] font-medium text-[#b4b4be]">Filtr Bliski Wschod</div>
          <div className="text-[12px] text-[#6b6b7b] mt-0.5">Ukryj przesiadki DOH, DXB, AUH itp.</div>
        </div>
        <Switch checked={excludeME} onCheckedChange={handleMEToggle} className="cursor-pointer" />
      </div>

      {Object.entries(grouped).map(([region, regionAirports]) => (
        <div key={region}>
          <h2 className="text-[13px] font-medium text-[#6b6b7b] uppercase tracking-wider mb-3">
            {REGIONS[region as keyof typeof REGIONS] ?? region}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {regionAirports.map((airport) => (
              <RouteCard key={airport.iata_code} airport={airport} onToggle={handleToggle} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
