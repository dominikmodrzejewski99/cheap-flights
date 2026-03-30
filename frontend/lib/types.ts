export interface Flight {
  id: number;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  airline: string;
  departure_date: string;
  return_date: string | null;
  layovers: string;
  layover_count: number;
  duration_minutes: number | null;
  booking_token: string;
  link: string;
  scraped_at: string;
}

export interface PriceHistory {
  origin: string;
  destination: string;
  min_price: number;
  avg_price: number;
  max_price: number;
  sample_count: number;
  recorded_date: string;
}

export interface Alert {
  id: number;
  origin: string;
  destination: string;
  max_price: number;
  is_active: boolean;
  last_triggered_at: string | null;
  created_at: string;
}

export interface Airport {
  iata_code: string;
  name: string;
  country: string;
  region: string;
  is_active: boolean;
}

export interface Settings {
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_to: string;
  scan_interval_minutes: number;
  exclude_middle_east: boolean;
}

export interface ScraperStatus {
  is_running: boolean;
  last_scan_at: string | null;
  next_scan_at: string | null;
  routes_count: number;
  last_error: string | null;
}
