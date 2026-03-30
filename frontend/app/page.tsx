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
      <div className="space-y-6">
        <h1 className="text-2xl font-bold font-mono">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-[#111118] rounded-xl p-5 border border-white/6 animate-pulse h-28" />
          ))}
        </div>
        <div className="bg-[#111118] rounded-xl p-6 border border-white/6 animate-pulse h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold font-mono">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingDown}
          label="Najniższa cena"
          value={cheapest > 0 ? `${cheapest.toLocaleString("pl-PL")} PLN` : "---"}
          subtitle="BKK/DMK"
          borderColor="#22C55E"
        />
        <StatCard
          icon={Plane}
          label="Średnia cena"
          value={avgPrice > 0 ? `${avgPrice.toLocaleString("pl-PL")} PLN` : "---"}
          subtitle={`${flights.length} lotów`}
          borderColor="#3B82F6"
        />
        <StatCard
          icon={Bell}
          label="Aktywne alerty"
          value={String(alertCount)}
          borderColor="#F59E0B"
        />
        <StatCard
          icon={Map}
          label="Skanowane trasy"
          value={String(scraperStatus?.routes_count ?? 0)}
          subtitle={scraperStatus?.is_running ? "Skanowanie..." : "Bezczynny"}
          borderColor="#A855F7"
        />
      </div>

      <div className="bg-[#111118] rounded-xl p-6 border border-white/6">
        <h2 className="text-lg font-semibold font-mono mb-4">Historia cen WAW → BKK</h2>
        <PriceChart data={history} period={period} onPeriodChange={setPeriod} />
      </div>

      <div className="bg-[#111118] rounded-xl p-6 border border-white/6">
        <h2 className="text-lg font-semibold font-mono mb-4">Najtańsze loty</h2>
        <FlightsTable flights={flights.slice(0, 20)} avgPrice={avgPrice} />
      </div>
    </div>
  );
}
