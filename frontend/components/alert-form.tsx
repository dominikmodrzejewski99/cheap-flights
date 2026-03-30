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
        render={<Button className="bg-[#3B82F6] hover:bg-[#2563EB] cursor-pointer" />}
      >
        <Plus className="w-4 h-4 mr-2" /> Dodaj alert
      </DialogTrigger>
      <DialogContent className="bg-[#111118] border-white/6">
        <DialogHeader>
          <DialogTitle className="font-mono">Nowy alert cenowy</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-[#94A3B8] text-sm">Lotnisko wylotu</Label>
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full mt-1 bg-[#0A0A0F] border border-white/6 rounded-lg px-3 py-2 text-sm cursor-pointer focus:border-[#3B82F6] focus:outline-none"
            >
              {airports.map((a) => (
                <option key={a.iata_code} value={a.iata_code}>
                  {a.iata_code} - {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label className="text-[#94A3B8] text-sm">Cel</Label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full mt-1 bg-[#0A0A0F] border border-white/6 rounded-lg px-3 py-2 text-sm cursor-pointer focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="BKK">BKK - Bangkok Suvarnabhumi</option>
              <option value="DMK">DMK - Bangkok Don Mueang</option>
            </select>
          </div>
          <div>
            <Label className="text-[#94A3B8] text-sm">Maksymalna cena (PLN)</Label>
            <Input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="np. 1500"
              className="mt-1 bg-[#0A0A0F] border-white/6 focus:border-[#3B82F6]"
              min={1}
              required
            />
          </div>
          <Button type="submit" className="w-full bg-[#3B82F6] hover:bg-[#2563EB] cursor-pointer" disabled={saving}>
            {saving ? "Zapisywanie..." : "Utwórz alert"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
