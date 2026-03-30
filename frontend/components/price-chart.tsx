"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { PriceHistory } from "@/lib/types";

interface PriceChartProps {
  data: PriceHistory[];
  period: string;
  onPeriodChange: (period: string) => void;
}

const PERIODS = [
  { value: "7d", label: "7 dni" },
  { value: "30d", label: "30 dni" },
  { value: "90d", label: "90 dni" },
];

export function PriceChart({ data, period, onPeriodChange }: PriceChartProps) {
  return (
    <div>
      <div className="flex gap-2 mb-4">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => onPeriodChange(p.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
              period === p.value
                ? "bg-[#3B82F6] text-white"
                : "bg-white/5 text-[#64748B] hover:text-[#E2E8F0]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="h-[300px]">
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[#64748B] text-sm">
            Brak danych historycznych
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="recorded_date"
                tickFormatter={(v) => new Date(v).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" })}
                tick={{ fill: "#64748B", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#64748B", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v} PLN`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111118",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(v) => new Date(v).toLocaleDateString("pl-PL")}
                formatter={(value, name) => {
                  const labels: Record<string, string> = { min_price: "Min", avg_price: "Średnia", max_price: "Max" };
                  return [`${Number(value).toLocaleString("pl-PL")} PLN`, labels[String(name)] ?? String(name)];
                }}
              />
              <Area
                type="monotone"
                dataKey="min_price"
                stroke="#22C55E"
                strokeWidth={2}
                fill="none"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="avg_price"
                stroke="#3B82F6"
                strokeWidth={2}
                fill="url(#priceGradient)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="max_price"
                stroke="#F59E0B"
                strokeWidth={1}
                strokeDasharray="4 4"
                fill="none"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
