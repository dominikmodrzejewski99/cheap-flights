"use client";

import { useEffect, useState } from "react";
import { getScraperStatus } from "@/lib/api";
import type { ScraperStatus } from "@/lib/types";

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "nigdy";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "teraz";
  if (mins < 60) return `${mins} min temu`;
  return `${Math.floor(mins / 60)}h temu`;
}

function timeUntil(dateStr: string | null): string {
  if (!dateStr) return "---";
  const diff = new Date(dateStr).getTime() - Date.now();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "wkrótce";
  if (mins < 60) return `za ${mins} min`;
  return `za ${Math.floor(mins / 60)}h`;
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
    <div className="flex items-center gap-2 text-xs text-[#64748B]">
      <span className="relative flex h-2.5 w-2.5">
        {isRunning && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
            isRunning ? "bg-[#22C55E]" : "bg-[#64748B]"
          }`}
        />
      </span>
      <div className="flex flex-col">
        <span>{isRunning ? "Skanowanie..." : `Skan: ${timeAgo(status?.last_scan_at ?? null)}`}</span>
        {!isRunning && status?.next_scan_at && (
          <span className="text-[10px]">Następny: {timeUntil(status.next_scan_at)}</span>
        )}
      </div>
    </div>
  );
}
