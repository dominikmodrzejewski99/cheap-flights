"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { PriceHistory } from "@/lib/types";

interface PriceChartProps {
  data: PriceHistory[];
  period: string;
  onPeriodChange: (period: string) => void;
}

const PERIODS = [
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
  { value: "90d", label: "90d" },
];

export function PriceChart({ data, period, onPeriodChange }: PriceChartProps) {
  return (
    <div>
      <div className="flex gap-1 mb-5">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => onPeriodChange(p.value)}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors duration-100 cursor-pointer ${
              period === p.value
                ? "bg-[#e4e4ec] text-[#101014]"
                : "text-[#6b6b7b] hover:text-[#b4b4be]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="h-[260px]">
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[#6b6b7b] text-sm">
            Brak danych
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e4e4ec" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#e4e4ec" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="recorded_date"
                tickFormatter={(v) => new Date(v).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" })}
                tick={{ fill: "#4a4a5a", fontSize: 10, fontFamily: "var(--font-fira-code)" }}
                axisLine={{ stroke: "#232330" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#4a4a5a", fontSize: 10, fontFamily: "var(--font-fira-code)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}`}
                width={48}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181e",
                  border: "1px solid #232330",
                  borderRadius: 6,
                  fontSize: 11,
                  fontFamily: "var(--font-fira-code)",
                  color: "#b4b4be",
                }}
                labelFormatter={(v) => new Date(v).toLocaleDateString("pl-PL")}
                formatter={(value, name) => {
                  const labels: Record<string, string> = { min_price: "Min", avg_price: "Avg", max_price: "Max" };
                  return [`${Number(value).toLocaleString("pl-PL")} PLN`, labels[String(name)] ?? String(name)];
                }}
              />
              <Area
                type="monotone"
                dataKey="min_price"
                stroke="#16a34a"
                strokeWidth={1.5}
                fill="none"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="avg_price"
                stroke="#e4e4ec"
                strokeWidth={1.5}
                fill="url(#priceGradient)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="max_price"
                stroke="#4a4a5a"
                strokeWidth={1}
                strokeDasharray="3 3"
                fill="none"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {data.length > 0 && (
        <div className="flex gap-5 mt-3 text-[10px] text-[#6b6b7b]">
          <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-[#16a34a] rounded-full inline-block" /> min</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-[#e4e4ec] rounded-full inline-block" /> avg</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-[#4a4a5a] rounded-full inline-block border-dashed" /> max</span>
        </div>
      )}
    </div>
  );
}
