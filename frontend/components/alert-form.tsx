"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { createAlert, getAirports } from "@/lib/api";
import type { Airport } from "@/lib/types";

interface AlertFormProps {
  onCreated: () => void;
}

export function AlertForm({ onCreated }: AlertFormProps) {
  const [open, setOpen] = useState(false);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [origin, setOrigin] = useState("WAW");
  const [destination, setDestination] = useState("BKK");
  const [maxPrice, setMaxPrice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAirports()
      .then((a) => setAirports(a.filter((ap) => ap.region !== "destination")))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!maxPrice) return;
    setSaving(true);
    try {
      await createAlert({ origin, destination, max_price: Number(maxPrice) });
      setOpen(false);
      setMaxPrice("");
      onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="bg-[#e4e4ec] text-[#101014] hover:bg-[#d1d1db] text-[13px] font-medium cursor-pointer h-8 px-3" />}
      >
        <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={2} /> Nowy alert
      </DialogTrigger>
      <DialogContent className="bg-[#18181e] border-[#232330]">
        <DialogHeader>
          <DialogTitle className="text-[15px] font-semibold text-[#e4e4ec]">Nowy alert cenowy</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Lotnisko wylotu</Label>
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full mt-1.5 bg-[#101014] border border-[#232330] rounded-md px-3 py-2 text-[13px] cursor-pointer focus:border-[#6b6b7b] focus:outline-none text-[#b4b4be]"
            >
              {airports.map((a) => (
                <option key={a.iata_code} value={a.iata_code}>
                  {a.iata_code} - {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Cel</Label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full mt-1.5 bg-[#101014] border border-[#232330] rounded-md px-3 py-2 text-[13px] cursor-pointer focus:border-[#6b6b7b] focus:outline-none text-[#b4b4be]"
            >
              <option value="BKK">BKK - Suvarnabhumi</option>
              <option value="DMK">DMK - Don Mueang</option>
            </select>
          </div>
          <div>
            <Label className="text-[12px] text-[#6b6b7b]">Max cena (PLN)</Label>
            <Input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="1500"
              className="mt-1.5 bg-[#101014] border-[#232330] focus:border-[#6b6b7b] text-[13px]"
              min={1}
              required
            />
          </div>
          <Button
            type="submit"
            className="w-full bg-[#e4e4ec] text-[#101014] hover:bg-[#d1d1db] text-[13px] font-medium cursor-pointer h-9"
            disabled={saving}
          >
            {saving ? "Zapisywanie..." : "Utworz alert"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
