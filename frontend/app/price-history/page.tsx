"use client";

import { useEffect, useState } from "react";
import { PriceChart } from "@/components/price-chart";
import { getAirports, getPriceHistory } from "@/lib/api";
import type { Airport, PriceHistory } from "@/lib/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function PriceHistoryPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [origin, setOrigin] = useState("WAW");
  const [destination, setDestination] = useState("BKK");
  const [period, setPeriod] = useState("7d");
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAirports()
      .then((a) => setAirports(a.filter((ap) => ap.region !== "destination")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    getPriceHistory(origin, destination, period)
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [origin, destination, period]);

  const minPrice = history.length > 0 ? Math.min(...history.map((h) => h.min_price)) : 0;
  const avgPrice = history.length > 0 ? Math.round(history.reduce((s, h) => s + h.avg_price, 0) / history.length) : 0;
  const maxPrice = history.length > 0 ? Math.max(...history.map((h) => h.max_price)) : 0;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-lg font-semibold text-[#e4e4ec]">Historia cen</h1>
        <p className="text-[13px] text-[#6b6b7b] mt-0.5">Porownanie cen w czasie</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          className="bg-[#18181e] border border-[#232330] rounded-md px-3 py-1.5 text-[13px] cursor-pointer focus:border-[#6b6b7b] focus:outline-none text-[#b4b4be]"
        >
          {airports.map((a) => (
            <option key={a.iata_code} value={a.iata_code}>
              {a.iata_code} - {a.name}
            </option>
          ))}
        </select>
        <span className="text-[#4a4a5a] text-sm">→</span>
        <select
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="bg-[#18181e] border border-[#232330] rounded-md px-3 py-1.5 text-[13px] cursor-pointer focus:border-[#6b6b7b] focus:outline-none text-[#b4b4be]"
        >
          <option value="BKK">BKK - Suvarnabhumi</option>
          <option value="DMK">DMK - Don Mueang</option>
        </select>
      </div>

      <div>
        {loading ? (
          <div className="h-[260px] animate-pulse rounded-lg bg-[#1e1e26]" />
        ) : (
          <PriceChart data={history} period={period} onPeriodChange={setPeriod} />
        )}
      </div>

      {history.length > 0 && (
        <div className="grid grid-cols-3 gap-px bg-[#232330] rounded-lg overflow-hidden">
          <div className="bg-background px-5 py-4">
            <div className="text-[11px] text-[#6b6b7b] uppercase tracking-wider mb-1">Min</div>
            <div className="font-mono text-lg font-semibold text-[#16a34a] tabular-nums">{minPrice.toLocaleString("pl-PL")} <span className="text-[11px] text-[#6b6b7b] font-normal">PLN</span></div>
          </div>
          <div className="bg-background px-5 py-4">
            <div className="text-[11px] text-[#6b6b7b] uppercase tracking-wider mb-1">Avg</div>
            <div className="font-mono text-lg font-semibold text-[#e4e4ec] tabular-nums">{avgPrice.toLocaleString("pl-PL")} <span className="text-[11px] text-[#6b6b7b] font-normal">PLN</span></div>
          </div>
          <div className="bg-background px-5 py-4">
            <div className="text-[11px] text-[#6b6b7b] uppercase tracking-wider mb-1">Max</div>
            <div className="font-mono text-lg font-semibold text-[#d97706] tabular-nums">{maxPrice.toLocaleString("pl-PL")} <span className="text-[11px] text-[#6b6b7b] font-normal">PLN</span></div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <h2 className="text-[13px] font-medium text-[#b4b4be] uppercase tracking-wider mb-4">Dane dzienne</h2>
          <div className="border border-[#232330] rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-[#232330] hover:bg-transparent">
                  <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">Data</TableHead>
                  <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider text-right">Min</TableHead>
                  <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider text-right">Avg</TableHead>
                  <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider text-right">Max</TableHead>
                  <TableHead className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider text-right">n</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.recorded_date} className="border-[#232330] hover:bg-[#1e1e26]/60">
                    <TableCell className="text-[13px] text-[#b4b4be]">{new Date(h.recorded_date).toLocaleDateString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-[13px] text-[#16a34a] tabular-nums">{h.min_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-[13px] text-[#b4b4be] tabular-nums">{h.avg_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-[13px] text-[#d97706] tabular-nums">{h.max_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right text-[13px] text-[#4a4a5a] tabular-nums">{h.sample_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
