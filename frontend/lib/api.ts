import type { Flight, PriceHistory, Alert, Airport, Settings, ScraperStatus } from "./types";

const BASE_URL = "http://localhost:8000";

async function fetchJSON<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function getFlights(origin?: string, maxPrice?: number): Promise<Flight[]> {
  const params = new URLSearchParams();
  if (origin) params.set("origin", origin);
  if (maxPrice) params.set("max_price", String(maxPrice));
  const qs = params.toString();
  return fetchJSON(`/flights/cheapest${qs ? `?${qs}` : ""}`);
}

export async function getPriceHistory(origin: string, destination = "BKK", period = "7d"): Promise<PriceHistory[]> {
  return fetchJSON(`/flights/history?origin=${origin}&destination=${destination}&period=${period}`);
}

export async function getAlerts(): Promise<Alert[]> {
  return fetchJSON("/alerts");
}

export async function createAlert(data: { origin: string; destination?: string; max_price: number }): Promise<Alert> {
  return fetchJSON("/alerts", { method: "POST", body: JSON.stringify(data) });
}

export async function deleteAlert(id: number): Promise<void> {
  await fetchJSON(`/alerts/${id}`, { method: "DELETE" });
}

export async function toggleAlert(id: number): Promise<Alert> {
  return fetchJSON(`/alerts/${id}/toggle`, { method: "PATCH" });
}

export async function getAirports(): Promise<Airport[]> {
  return fetchJSON("/routes");
}

export async function toggleAirport(iataCode: string): Promise<Airport> {
  return fetchJSON(`/routes/${iataCode}/toggle`, { method: "PATCH" });
}

export async function getSettings(): Promise<Settings> {
  return fetchJSON("/settings");
}

export async function updateSettings(data: Partial<Settings & { smtp_password?: string }>): Promise<Settings> {
  return fetchJSON("/settings", { method: "PUT", body: JSON.stringify(data) });
}

export async function getScraperStatus(): Promise<ScraperStatus> {
  return fetchJSON("/scraper/status");
}
