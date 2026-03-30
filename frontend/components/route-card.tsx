"use client";

import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Airport } from "@/lib/types";
import { REGIONS } from "@/lib/constants";

interface RouteCardProps {
  airport: Airport;
  onToggle: (iataCode: string) => void;
}

export function RouteCard({ airport, onToggle }: RouteCardProps) {
  const regionLabel = REGIONS[airport.region as keyof typeof REGIONS] ?? airport.region;

  return (
    <div className={`bg-[#111118] rounded-xl p-5 border transition-all duration-150 ${airport.is_active ? "border-white/6 hover:border-white/10" : "border-white/3 opacity-60"}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-2xl font-bold text-[#3B82F6]">{airport.iata_code}</span>
        <Switch checked={airport.is_active} onCheckedChange={() => onToggle(airport.iata_code)} className="cursor-pointer" />
      </div>
      <div className="text-sm font-medium text-[#E2E8F0]">{airport.name}</div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-xs text-[#64748B]">{airport.country}</span>
        <Badge variant="secondary" className="text-[10px] bg-white/5 text-[#94A3B8]">
          {regionLabel}
        </Badge>
      </div>
    </div>
  );
}
