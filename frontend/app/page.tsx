"use client";

import { useEffect, useState } from "react";
import { Plane, TrendingDown, Bell, Map } from "lucide-react";
import { StatCard } from "@/components/stat-card";
import { FlightsTable } from "@/components/flights-table";
import { PriceChart } from "@/components/price-chart";
import { getFlights, getPriceHistory, getAlerts, getScraperStatus } from "@/lib/api";
import type { Flight, PriceHistory, ScraperStatus } from "@/lib/types";

export default function DashboardPage() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [scraperStatus, setScraperStatus] = useState<ScraperStatus | null>(null);
  const [period, setPeriod] = useState("7d");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getFlights().catch(() => []),
      getPriceHistory("WAW", "BKK", period).catch(() => []),
      getAlerts().catch(() => []),
      getScraperStatus().catch(() => null),
    ]).then(([f, h, a, s]) => {
      setFlights(f);
      setHistory(h);
      setAlertCount(a.length);
      setScraperStatus(s);
      setLoading(false);
    });
  }, [period]);

  const cheapest = flights.length > 0 ? Math.min(...flights.map((f) => f.price)) : 0;
  const avgPrice = flights.length > 0 ? Math.round(flights.reduce((sum, f) => sum + f.price, 0) / flights.length) : 0;

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="h-5 w-32 bg-[#1e1e26] rounded animate-pulse" />
          <div className="h-3 w-48 bg-[#1e1e26] rounded animate-pulse mt-2" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-2 animate-pulse">
              <div className="h-3 w-16 bg-[#1e1e26] rounded" />
              <div className="h-6 w-24 bg-[#1e1e26] rounded" />
            </div>
          ))}
        </div>
        <div className="h-72 bg-[#1e1e26] rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-lg font-semibold text-[#e4e4ec]">Dashboard</h1>
        <p className="text-[13px] text-[#6b6b7b] mt-0.5">Loty do Bangkoku z {scraperStatus?.routes_count ?? 0} lotnisk</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        <StatCard
          icon={TrendingDown}
          label="Najnizsza"
          value={cheapest > 0 ? `${cheapest.toLocaleString("pl-PL")} PLN` : "---"}
          subtitle="BKK / DMK"
        />
        <StatCard
          icon={Plane}
          label="Srednia"
          value={avgPrice > 0 ? `${avgPrice.toLocaleString("pl-PL")} PLN` : "---"}
          subtitle={`${flights.length} lotow`}
        />
        <StatCard
          icon={Bell}
          label="Alerty"
          value={String(alertCount)}
        />
        <StatCard
          icon={Map}
          label="Status"
          value={scraperStatus?.is_running ? "Aktywny" : "Idle"}
          subtitle={scraperStatus?.is_running ? "Skanowanie..." : undefined}
        />
      </div>

      <div className="border-t border-[#232330] pt-8">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-[13px] font-medium text-[#b4b4be] uppercase tracking-wider">Historia cen WAW - BKK</h2>
        </div>
        <PriceChart data={history} period={period} onPeriodChange={setPeriod} />
      </div>

      <div className="border-t border-[#232330] pt-8">
        <h2 className="text-[13px] font-medium text-[#b4b4be] uppercase tracking-wider mb-5">Najtansze loty</h2>
        <FlightsTable flights={flights.slice(0, 20)} avgPrice={avgPrice} />
      </div>
    </div>
  );
}
