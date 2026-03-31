"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, TrendingDown, Bell, Map, Settings, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { ScraperStatusIndicator } from "./scraper-status";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/price-history", label: "Historia cen", icon: TrendingDown },
  { href: "/alerts", label: "Alerty", icon: Bell },
  { href: "/routes", label: "Trasy", icon: Map },
  { href: "/settings", label: "Ustawienia", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed top-5 left-5 z-50 lg:hidden p-2 rounded-md bg-[#18181e] border border-[#232330] cursor-pointer"
        aria-label={open ? "Zamknij menu" : "Otwórz menu"}
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-56 bg-background border-r border-[#232330] flex flex-col transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-5 py-7">
          <span className="text-sm font-semibold tracking-wide text-[#e4e4ec] uppercase">CheapFlights</span>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors duration-100 cursor-pointer ${
                  isActive
                    ? "bg-[#1e1e26] text-[#e4e4ec]"
                    : "text-[#6b6b7b] hover:text-[#b4b4be] hover:bg-[#1e1e26]/50"
                }`}
              >
                <item.icon className="w-4 h-4" strokeWidth={1.5} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-5 py-5 border-t border-[#232330]">
          <ScraperStatusIndicator />
        </div>
      </aside>
    </>
  );
}
