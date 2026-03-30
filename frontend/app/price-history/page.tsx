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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold font-mono">Historia cen</h1>

      <div className="flex flex-wrap gap-3">
        <select
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          className="bg-[#111118] border border-white/6 rounded-lg px-3 py-2 text-sm cursor-pointer focus:border-[#3B82F6] focus:outline-none"
        >
          {airports.map((a) => (
            <option key={a.iata_code} value={a.iata_code}>
              {a.iata_code} - {a.name}
            </option>
          ))}
        </select>
        <span className="text-[#64748B] self-center">→</span>
        <select
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="bg-[#111118] border border-white/6 rounded-lg px-3 py-2 text-sm cursor-pointer focus:border-[#3B82F6] focus:outline-none"
        >
          <option value="BKK">BKK - Bangkok Suvarnabhumi</option>
          <option value="DMK">DMK - Bangkok Don Mueang</option>
        </select>
      </div>

      <div className="bg-[#111118] rounded-xl p-6 border border-white/6">
        {loading ? (
          <div className="h-[300px] animate-pulse rounded-lg bg-white/5" />
        ) : (
          <PriceChart data={history} period={period} onPeriodChange={setPeriod} />
        )}
      </div>

      {history.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#111118] rounded-xl p-5 border border-white/6 text-center">
            <div className="text-xs text-[#64748B] uppercase tracking-wider mb-1">Minimum</div>
            <div className="font-mono text-xl font-bold text-[#22C55E]">{minPrice.toLocaleString("pl-PL")} PLN</div>
          </div>
          <div className="bg-[#111118] rounded-xl p-5 border border-white/6 text-center">
            <div className="text-xs text-[#64748B] uppercase tracking-wider mb-1">Średnia</div>
            <div className="font-mono text-xl font-bold text-[#3B82F6]">{avgPrice.toLocaleString("pl-PL")} PLN</div>
          </div>
          <div className="bg-[#111118] rounded-xl p-5 border border-white/6 text-center">
            <div className="text-xs text-[#64748B] uppercase tracking-wider mb-1">Maksimum</div>
            <div className="font-mono text-xl font-bold text-[#F59E0B]">{maxPrice.toLocaleString("pl-PL")} PLN</div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="bg-[#111118] rounded-xl p-6 border border-white/6">
          <h2 className="text-lg font-semibold font-mono mb-4">Dzienne dane</h2>
          <div className="rounded-xl border border-white/6 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-white/6 hover:bg-transparent">
                  <TableHead className="text-[#64748B]">Data</TableHead>
                  <TableHead className="text-[#64748B] text-right">Min</TableHead>
                  <TableHead className="text-[#64748B] text-right">Średnia</TableHead>
                  <TableHead className="text-[#64748B] text-right">Max</TableHead>
                  <TableHead className="text-[#64748B] text-right">Próbki</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.recorded_date} className="border-white/6 hover:bg-white/3">
                    <TableCell className="text-sm">{new Date(h.recorded_date).toLocaleDateString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-[#22C55E]">{h.min_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{h.avg_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-[#F59E0B]">{h.max_price.toLocaleString("pl-PL")}</TableCell>
                    <TableCell className="text-right text-sm text-[#64748B]">{h.sample_count}</TableCell>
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
