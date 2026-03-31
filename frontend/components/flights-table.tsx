"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { ArrowUpRight } from "lucide-react";
import type { Flight } from "@/lib/types";
import { MIDDLE_EAST_CODES } from "@/lib/constants";

interface FlightsTableProps {
  flights: Flight[];
  avgPrice?: number;
}

function hasMiddleEastLayover(flight: Flight): boolean {
  if (!flight.layovers) return false;
  const codes = flight.layovers.split(",").map((c) => c.trim().toUpperCase());
  return codes.some((c) => MIDDLE_EAST_CODES.includes(c));
}

function formatDuration(mins: number | null): string {
  if (!mins) return "---";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m > 0 ? `${m}m` : ""}`.trim();
}

export function FlightsTable({ flights, avgPrice }: FlightsTableProps) {
  const [hideME, setHideME] = useState(false);

  const filtered = hideME ? flights.filter((f) => !hasMiddleEastLayover(f)) : flights;

  return (
    <div>
      <div className="flex items-center gap-2.5 mb-5">
        <Switch checked={hideME} onCheckedChange={setHideME} className="cursor-pointer" />
        <span className="text-[12px] text-[#6b6b7b]">Ukryj loty przez Bliski Wschód</span>
      </div>

      <div className="border border-[#232330] rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-[#232330] hover:bg-transparent">
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Trasa</TableHead>
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Linia</TableHead>
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Data</TableHead>
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Czas</TableHead>
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Przesiadki</TableHead>
              <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider text-right">Cena</TableHead>
              <TableHead className="w-8"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-[#6b6b7b] py-12 text-sm">
                  Brak lotów
                </TableCell>
              </TableRow>
            )}
            {filtered.map((flight) => {
              const isCheap = avgPrice && flight.price < avgPrice;
              return (
                <TableRow
                  key={flight.id}
                  className="border-[#232330] hover:bg-[#1e1e26]/60 cursor-pointer transition-colors duration-100 group"
                  onClick={() => flight.link && window.open(flight.link, "_blank", "noopener")}
                >
                  <TableCell className="font-mono text-[13px] text-[#e4e4ec]">
                    {flight.origin} <span className="text-[#6b6b7b]">→</span> {flight.destination}
                  </TableCell>
                  <TableCell className="text-[13px] text-[#b4b4be]">{flight.airline}</TableCell>
                  <TableCell className="text-[13px] text-[#6b6b7b] tabular-nums">
                    {new Date(flight.departure_date).toLocaleDateString("pl-PL", { day: "2-digit", month: "short" })}
                  </TableCell>
                  <TableCell className="text-[13px] text-[#6b6b7b] tabular-nums">
                    {formatDuration(flight.duration_minutes)}
                  </TableCell>
                  <TableCell className="text-[13px]">
                    {flight.layover_count === 0 ? (
                      <span className="text-[#16a34a]">Direct</span>
                    ) : (
                      <span className="text-[#6b6b7b]">{flight.layover_count}x <span className="text-[#4a4a5a]">{flight.layovers}</span></span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[13px] font-semibold tabular-nums">
                    <span className={isCheap ? "text-[#16a34a]" : "text-[#e4e4ec]"}>
                      {flight.price.toLocaleString("pl-PL")} <span className="text-[#6b6b7b] font-normal text-[11px]">PLN</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    {flight.link && (
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#4a4a5a] group-hover:text-[#b4b4be] transition-colors duration-100" strokeWidth={1.5} />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
