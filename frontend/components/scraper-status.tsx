"use client";

import { useEffect, useState } from "react";
import { getScraperStatus } from "@/lib/api";
import type { ScraperStatus } from "@/lib/types";

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "nigdy";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "teraz";
  if (mins < 60) return `${mins}m temu`;
  return `${Math.floor(mins / 60)}h temu`;
}

export function ScraperStatusIndicator() {
  const [status, setStatus] = useState<ScraperStatus | null>(null);

  useEffect(() => {
    getScraperStatus().then(setStatus).catch(() => {});
    const interval = setInterval(() => {
      getScraperStatus().then(setStatus).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const isRunning = status?.is_running ?? false;

  return (
    <div className="flex items-center gap-2 text-[11px] text-[#6b6b7b]">
      <span
        className={`inline-block w-1.5 h-1.5 rounded-full ${
          isRunning ? "bg-[#16a34a] animate-pulse" : "bg-[#4a4a5a]"
        }`}
      />
      <span>{isRunning ? "Skanowanie..." : timeAgo(status?.last_scan_at ?? null)}</span>
    </div>
  );
}
