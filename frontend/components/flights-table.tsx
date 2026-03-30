"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { ExternalLink } from "lucide-react";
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

export function FlightsTable({ flights, avgPrice }: FlightsTableProps) {
  const [hideME, setHideME] = useState(false);

  const filtered = hideME ? flights.filter((f) => !hasMiddleEastLayover(f)) : flights;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Switch checked={hideME} onCheckedChange={setHideME} className="cursor-pointer" />
        <span className="text-sm text-[#64748B]">Ukryj loty przez Bliski Wschód</span>
      </div>

      <div className="rounded-xl border border-white/6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-white/6 hover:bg-transparent">
              <TableHead className="text-[#64748B]">Trasa</TableHead>
              <TableHead className="text-[#64748B]">Linia</TableHead>
              <TableHead className="text-[#64748B]">Data</TableHead>
              <TableHead className="text-[#64748B]">Przesiadki</TableHead>
              <TableHead className="text-[#64748B] text-right">Cena</TableHead>
              <TableHead className="text-[#64748B] w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-[#64748B] py-8">
                  Brak lotów
                </TableCell>
              </TableRow>
            )}
            {filtered.map((flight) => (
              <TableRow
                key={flight.id}
                className="border-white/6 hover:bg-white/5 cursor-pointer transition-colors duration-150 group"
                onClick={() => flight.link && window.open(flight.link, "_blank", "noopener")}
              >
                <TableCell className="font-mono text-sm">
                  {flight.origin} → {flight.destination}
                </TableCell>
                <TableCell className="text-sm">{flight.airline}</TableCell>
                <TableCell className="text-sm text-[#94A3B8]">
                  {new Date(flight.departure_date).toLocaleDateString("pl-PL")}
                </TableCell>
                <TableCell className="text-sm text-[#94A3B8]">
                  {flight.layover_count === 0 ? (
                    <span className="text-[#22C55E]">Bezpośredni</span>
                  ) : (
                    <span>{flight.layover_count}x ({flight.layovers})</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono font-bold">
                  <span className={avgPrice && flight.price < avgPrice ? "text-[#22C55E]" : "text-[#E2E8F0]"}>
                    {flight.price.toLocaleString("pl-PL")} PLN
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  {flight.link && (
                    <ExternalLink className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#3B82F6] transition-colors duration-150" />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
