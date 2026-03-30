# Cheap Flights — Design Spec

## Overview

Application that finds the cheapest flights from Poland and European countries to Bangkok (BKK/DMK), with email notifications and a premium dashboard UI.

## Requirements

- **Destination:** Bangkok (BKK, DMK)
- **Departure airports:** Polish (WAW, KRK, GDN, WRO, KTW, POZ) + European hubs (BER, BUD, VIE, PRG) + Scandinavia (CPH, ARN, OSL, HEL)
- **Scan interval:** Every hour
- **Notifications:** Immediate email when price drops below configured threshold
- **Filter:** Option to exclude Middle East layovers (DOH, DXB, AUH, BAH, MCT, RUH, AMM, KWI)
- **Environment:** Local Windows machine
- **UI:** Pro-level dashboard with dark mode, price history charts, alerts management

## Architecture

Three components running locally:

### 1. Scraper Service (Python)

**Hybrid scraping strategy:**

- **Primary:** SerpAPI (Google Flights API) — reliable structured JSON, paid (~$50/mo for 5000 queries)
- **Fallback:** Selenium with undetected-chromedriver — free, used when SerpAPI quota is exhausted
- **Scheduler:** APScheduler running every hour

**Scraping flow:**
1. For each departure airport → query flights to BKK (flexible dates, ±30 days)
2. Filter results: optionally exclude Middle East layover airports by IATA code
3. Save to SQLite (flights + price_history tables)
4. Compare prices against alert thresholds
5. If price < threshold → send email immediately via SMTP

**Key libraries:** httpx, beautifulsoup4, selenium, undetected-chromedriver, serpapi, apscheduler

### 2. API Service (Python — FastAPI)

Runs in the same process as the scraper (single uvicorn instance).

**Endpoints:**
- `GET /flights/cheapest` — current cheapest flights with filters
- `GET /flights/history?route=WAW-BKK&period=7d` — price history for charts
- `GET /routes` — configured departure airports
- `POST /routes` — add/remove departure airports
- `GET /alerts` — list alert thresholds
- `POST /alerts` — create/update/delete alerts
- `GET /settings` — app settings (SMTP, scan interval)
- `PUT /settings` — update settings
- `GET /scraper/status` — last scan time, next scan, status

**Database: SQLite** (single file, zero config)

Tables:
- `flights` — scraped flight data (price, route, departure_date, airline, layovers, scrape_timestamp)
- `price_history` — aggregated price per route per day (for charts)
- `alerts` — user-configured price thresholds per route
- `airports` — departure/destination airport definitions
- `settings` — SMTP config, scan interval, preferences

**Key libraries:** fastapi, uvicorn, sqlalchemy, pydantic, alembic

### 3. Dashboard (Next.js)

Separate dev server on port 3000, communicates with FastAPI on port 8000.

**Pages:**
- **Dashboard** — 4 stat cards (lowest price, avg price, active alerts, scanned routes) + price history line chart + cheapest flights table
- **Price History** — interactive Line/Area chart per route (Recharts), time range selector (7d/30d/90d)
- **Alerts** — CRUD for price thresholds, trigger history, enable/disable per route
- **Routes** — manage departure airports (add/remove), toggle Middle East filter
- **Settings** — SMTP configuration, scan interval, email preferences

**Design System:**
- **Style:** Dark Mode OLED (#0A0A0F background)
- **Colors:** Primary #1E40AF, Secondary #3B82F6, CTA/Alert #F59E0B, Success #22C55E, Purple #A855F7
- **Typography:** Fira Sans (body) + Fira Code (numbers/data)
- **Effects:** Minimal glow, dark-to-light transitions, high readability
- **Icons:** Lucide (SVG, no emojis)

**Key libraries:** next 15, shadcn/ui, tailwindcss, recharts, lucide-react

### 4. Email Notifications

- **Transport:** smtplib (user configures SMTP in Settings page)
- **Alert email:** Immediate — route, price, airline, layovers, % below average, link to book
- **Daily digest (optional):** TOP 5 cheapest flights from last 24h
- **Templates:** HTML emails with clean layout matching dashboard aesthetic

## Running Locally

```bash
# Backend (scraper + API)
cd backend
pip install -r requirements.txt
python main.py
# → FastAPI on http://localhost:8000, scraper starts automatically

# Frontend
cd frontend
npm install
npm run dev
# → Next.js on http://localhost:3000
```

## Middle East Filter

Configurable in Routes page. When enabled, flights with layovers at these airports are excluded:
- DOH (Doha), DXB (Dubai), AUH (Abu Dhabi), BAH (Bahrain)
- MCT (Muscat), RUH (Riyadh), AMM (Amman), KWI (Kuwait)

Filter is applied at scraper level (results not stored) and can also be toggled in the dashboard table view.

## Departure Airports

### Poland
WAW (Warszawa), KRK (Kraków), GDN (Gdańsk), WRO (Wrocław), KTW (Katowice), POZ (Poznań)

### European Hubs
BER (Berlin), BUD (Budapeszt), VIE (Wiedeń), PRG (Praga)

### Scandinavia
CPH (Kopenhaga), ARN (Sztokholm), OSL (Oslo), HEL (Helsinki)
