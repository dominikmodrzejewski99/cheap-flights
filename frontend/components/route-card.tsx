"use client";

import { Switch } from "@/components/ui/switch";
import type { Airport } from "@/lib/types";

interface RouteCardProps {
  airport: Airport;
  onToggle: (iataCode: string) => void;
}

export function RouteCard({ airport, onToggle }: RouteCardProps) {
  return (
    <div className={`border rounded-lg px-4 py-3 transition-colors duration-100 ${
      airport.is_active
        ? "border-[#232330] hover:border-[#2a2a36]"
        : "border-[#1e1e26] opacity-40"
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-lg font-semibold text-[#e4e4ec]">{airport.iata_code}</span>
        <Switch checked={airport.is_active} onCheckedChange={() => onToggle(airport.iata_code)} className="cursor-pointer" />
      </div>
      <div className="text-[12px] text-[#6b6b7b] leading-tight">{airport.name}</div>
      <div className="text-[11px] text-[#4a4a5a] mt-1">{airport.country}</div>
    </div>
  );
}
