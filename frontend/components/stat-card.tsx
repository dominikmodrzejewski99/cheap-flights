import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  subtitle?: string;
  change?: { value: string; positive: boolean };
}

export function StatCard({ icon: Icon, label, value, subtitle, change }: StatCardProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5 text-[#6b6b7b]" strokeWidth={1.5} />
        <span className="text-[11px] text-[#6b6b7b] font-medium uppercase tracking-wider">{label}</span>
      </div>
      <div className="font-mono text-[22px] font-semibold text-[#e4e4ec] tabular-nums leading-none">{value}</div>
      <div className="flex items-center gap-2">
        {subtitle && <span className="text-[11px] text-[#6b6b7b]">{subtitle}</span>}
        {change && (
          <span className={`text-[11px] font-medium font-mono ${change.positive ? "text-[#16a34a]" : "text-[#d97706]"}`}>
            {change.positive ? "\u2193" : "\u2191"} {change.value}
          </span>
        )}
      </div>
    </div>
  );
}
