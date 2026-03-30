import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  subtitle?: string;
  change?: { value: string; positive: boolean };
  borderColor?: string;
}

export function StatCard({ icon: Icon, label, value, subtitle, change, borderColor = "#3B82F6" }: StatCardProps) {
  return (
    <div
      className="bg-[#111118] rounded-xl p-5 border border-white/6 transition-all duration-200 hover:border-white/10"
      style={{ borderLeftColor: borderColor, borderLeftWidth: 3 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-[#64748B]" />
        <span className="text-xs text-[#64748B] font-medium uppercase tracking-wider">{label}</span>
      </div>
      <div className="font-mono text-2xl font-bold text-[#E2E8F0]">{value}</div>
      <div className="flex items-center justify-between mt-1">
        {subtitle && <span className="text-xs text-[#64748B]">{subtitle}</span>}
        {change && (
          <span className={`text-xs font-medium ${change.positive ? "text-[#22C55E]" : "text-[#F59E0B]"}`}>
            {change.positive ? "\u2193" : "\u2191"} {change.value}
          </span>
        )}
      </div>
    </div>
  );
}
