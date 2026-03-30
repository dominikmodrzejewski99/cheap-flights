# Cheap Flights Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an app that scrapes cheapest flights from PL/EU/Scandinavia to Bangkok (BKK + DMK) every hour, alerts via email, and displays results in a premium dark-mode dashboard.

**Architecture:** Python backend (FastAPI + hybrid scraper + APScheduler + SQLite) serving REST API on port 8000. Next.js 15 frontend (shadcn/ui + Recharts) on port 3000. Single `python main.py` runs API + scraper together.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy, APScheduler, SerpAPI, Selenium, httpx | Next.js 15, shadcn/ui, Tailwind CSS, Recharts, Lucide React

**Spec:** `docs/superpowers/specs/2026-03-30-cheap-flights-design.md`

**Design System:** `design-system/cheap-flights/MASTER.md`

---

## File Structure

```
backend/
  main.py                         # Entry: uvicorn + APScheduler startup
  requirements.txt                # Python dependencies
  .env.example                    # Env var template
  app/
    __init__.py
    config.py                     # Pydantic Settings (env vars, defaults)
    database.py                   # SQLAlchemy engine, sessionmaker, Base
    models.py                     # ORM models: Flight, PriceHistory, Alert, Airport, Settings
    schemas.py                    # Pydantic request/response schemas
    seed.py                       # Seed airports on first run
    api/
      __init__.py
      router.py                   # Aggregates all sub-routers
      flights.py                  # GET /flights/cheapest, GET /flights/history
      alerts.py                   # GET/POST/DELETE /alerts
      routes.py                   # GET/POST/DELETE /routes
      settings.py                 # GET/PUT /settings
      scraper_status.py           # GET /scraper/status
    scraper/
      __init__.py
      scheduler.py                # APScheduler config + job registration
      serpapi_scraper.py          # SerpAPI Google Flights client
      selenium_scraper.py         # Selenium fallback scraper
      hybrid_scraper.py           # Orchestrator: tries SerpAPI, falls back to Selenium
      filters.py                  # Middle East layover filter
    notifications/
      __init__.py
      email_service.py            # SMTP sending logic
      templates.py                # HTML email template strings
  tests/
    __init__.py
    conftest.py                   # Fixtures: test DB session, test client
    test_models.py                # DB model tests
    test_filters.py               # Middle East filter tests
    test_serpapi_scraper.py       # SerpAPI parser tests (mocked responses)
    test_hybrid_scraper.py        # Hybrid orchestration tests
    test_api_flights.py           # Flight endpoint tests
    test_api_alerts.py            # Alert endpoint tests
    test_api_routes.py            # Route endpoint tests
    test_api_settings.py          # Settings endpoint tests
    test_email_service.py         # Email sending tests

frontend/
  package.json
  next.config.ts
  tailwind.config.ts
  app/
    layout.tsx                    # Root layout with sidebar, fonts, dark theme
    page.tsx                      # Dashboard page
    price-history/
      page.tsx                    # Price history charts
    alerts/
      page.tsx                    # Alert management
    routes/
      page.tsx                    # Airport/route management
    settings/
      page.tsx                    # SMTP + preferences
  components/
    sidebar.tsx                   # Navigation sidebar
    stat-card.tsx                 # Stat card (reusable)
    flights-table.tsx             # Cheapest flights table
    price-chart.tsx               # Recharts Line/Area chart
    alert-form.tsx                # Create/edit alert dialog
    route-card.tsx                # Airport toggle card
    scraper-status.tsx            # Scraper status indicator
  lib/
    api.ts                        # Fetch wrapper for FastAPI
    types.ts                      # TypeScript interfaces matching Pydantic schemas
    constants.ts                  # Airport data, ME filter codes
```

---

## Chunk 1: Backend Foundation

### Task 1: Project scaffolding and dependencies

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/.env.example`
- Create: `backend/app/__init__.py`

- [ ] **Step 1: Create backend directory and requirements.txt**

```txt
fastapi==0.115.0
uvicorn[standard]==0.30.0
sqlalchemy==2.0.35
pydantic==2.9.0
pydantic-settings==2.5.0
httpx==0.27.0
apscheduler==3.10.4
google-search-results==2.4.2
selenium==4.25.0
undetected-chromedriver==3.5.5
beautifulsoup4==4.12.3
python-dotenv==1.0.1
pytest==8.3.0
pytest-asyncio==0.24.0
```

- [ ] **Step 2: Create .env.example**

```env
SERPAPI_KEY=your_serpapi_key_here
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_TO=your_email@gmail.com
DATABASE_URL=sqlite:///./flights.db
```

- [ ] **Step 3: Create app/__init__.py (empty)**

- [ ] **Step 4: Install dependencies**

Run: `cd backend && pip install -r requirements.txt`
Expected: All packages install successfully

- [ ] **Step 5: Commit**

```bash
git add backend/requirements.txt backend/.env.example backend/app/__init__.py
git commit -m "feat: scaffold backend with dependencies"
```

---

### Task 2: Config and database setup

**Files:**
- Create: `backend/app/config.py`
- Create: `backend/app/database.py`

- [ ] **Step 1: Write config.py**

```python
from pydantic_settings import BaseSettings


class AppConfig(BaseSettings):
    database_url: str = "sqlite:///./flights.db"
    serpapi_key: str = ""
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_to: str = ""
    scan_interval_minutes: int = 60

    class Config:
        env_file = ".env"


config = AppConfig()
```

- [ ] **Step 2: Write database.py**

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.config import config

engine = create_engine(
    config.database_url,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/config.py backend/app/database.py
git commit -m "feat: add config and database setup"
```

---

### Task 3: Database models

**Files:**
- Create: `backend/app/models.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/conftest.py`
- Create: `backend/tests/test_models.py`

- [ ] **Step 1: Write test for models**

```python
# tests/test_models.py
from datetime import datetime, date
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import Flight, PriceHistory, Alert, Airport, AppSettings


def get_test_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)
    return Session()


def test_create_flight():
    db = get_test_session()
    flight = Flight(
        origin="WAW",
        destination="BKK",
        price=1247,
        currency="PLN",
        airline="Qatar Airways",
        departure_date=date(2026, 4, 15),
        return_date=date(2026, 4, 29),
        layovers="DOH",
        layover_count=1,
        duration_minutes=840,
        link="https://google.com/flights?q=...",
        scraped_at=datetime.utcnow(),
    )
    db.add(flight)
    db.commit()
    assert flight.id is not None
    assert flight.price == 1247


def test_create_alert():
    db = get_test_session()
    alert = Alert(
        origin="WAW",
        destination="BKK",
        max_price=1500,
        is_active=True,
    )
    db.add(alert)
    db.commit()
    assert alert.id is not None
    assert alert.max_price == 1500


def test_create_airport():
    db = get_test_session()
    airport = Airport(
        iata_code="WAW",
        name="Warsaw Chopin",
        country="Poland",
        region="poland",
        is_active=True,
    )
    db.add(airport)
    db.commit()
    assert airport.iata_code == "WAW"


def test_create_price_history():
    db = get_test_session()
    entry = PriceHistory(
        origin="WAW",
        destination="BKK",
        min_price=1247,
        avg_price=1892,
        max_price=2450,
        sample_count=5,
        recorded_date=date(2026, 3, 30),
    )
    db.add(entry)
    db.commit()
    assert entry.min_price == 1247


def test_create_app_settings():
    db = get_test_session()
    settings = AppSettings(
        key="smtp_host",
        value="smtp.gmail.com",
    )
    db.add(settings)
    db.commit()
    assert settings.key == "smtp_host"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend && python -m pytest tests/test_models.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.models'`

- [ ] **Step 3: Write models.py**

```python
from datetime import datetime, date
from sqlalchemy import String, Integer, Float, Boolean, Date, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Flight(Base):
    __tablename__ = "flights"

    id: Mapped[int] = mapped_column(primary_key=True)
    origin: Mapped[str] = mapped_column(String(10), index=True)
    destination: Mapped[str] = mapped_column(String(10), index=True)
    price: Mapped[float] = mapped_column(Float)
    currency: Mapped[str] = mapped_column(String(10), default="PLN")
    airline: Mapped[str] = mapped_column(String(100))
    departure_date: Mapped[date] = mapped_column(Date)
    return_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    layovers: Mapped[str] = mapped_column(String(200), default="")
    layover_count: Mapped[int] = mapped_column(Integer, default=0)
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    link: Mapped[str] = mapped_column(Text, default="")
    scraped_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class PriceHistory(Base):
    __tablename__ = "price_history"

    id: Mapped[int] = mapped_column(primary_key=True)
    origin: Mapped[str] = mapped_column(String(10), index=True)
    destination: Mapped[str] = mapped_column(String(10), index=True)
    min_price: Mapped[float] = mapped_column(Float)
    avg_price: Mapped[float] = mapped_column(Float)
    max_price: Mapped[float] = mapped_column(Float)
    sample_count: Mapped[int] = mapped_column(Integer)
    recorded_date: Mapped[date] = mapped_column(Date, index=True)


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(primary_key=True)
    origin: Mapped[str] = mapped_column(String(10))
    destination: Mapped[str] = mapped_column(String(10), default="BKK")
    max_price: Mapped[float] = mapped_column(Float)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_triggered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Airport(Base):
    __tablename__ = "airports"

    iata_code: Mapped[str] = mapped_column(String(10), primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    country: Mapped[str] = mapped_column(String(100))
    region: Mapped[str] = mapped_column(String(50))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class AppSettings(Base):
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[str] = mapped_column(Text, default="")
```

- [ ] **Step 4: Create conftest.py and tests/__init__.py**

```python
# tests/conftest.py
import sys
from pathlib import Path

# Add backend to path so `app` package is importable
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
```

```python
# tests/__init__.py
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd backend && python -m pytest tests/test_models.py -v`
Expected: 5 tests PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/models.py backend/tests/
git commit -m "feat: add database models with tests"
```

---

### Task 4: Pydantic schemas

**Files:**
- Create: `backend/app/schemas.py`

- [ ] **Step 1: Write schemas.py**

```python
from datetime import datetime, date
from pydantic import BaseModel


# --- Flights ---

class FlightOut(BaseModel):
    id: int
    origin: str
    destination: str
    price: float
    currency: str
    airline: str
    departure_date: date
    return_date: date | None
    layovers: str
    layover_count: int
    duration_minutes: int | None
    link: str
    scraped_at: datetime

    class Config:
        from_attributes = True


class PriceHistoryOut(BaseModel):
    origin: str
    destination: str
    min_price: float
    avg_price: float
    max_price: float
    sample_count: int
    recorded_date: date

    class Config:
        from_attributes = True


# --- Alerts ---

class AlertCreate(BaseModel):
    origin: str
    destination: str = "BKK"
    max_price: float


class AlertOut(BaseModel):
    id: int
    origin: str
    destination: str
    max_price: float
    is_active: bool
    last_triggered_at: datetime | None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Airports ---

class AirportOut(BaseModel):
    iata_code: str
    name: str
    country: str
    region: str
    is_active: bool

    class Config:
        from_attributes = True


class AirportToggle(BaseModel):
    iata_code: str
    is_active: bool


# --- Settings ---

class SettingsOut(BaseModel):
    smtp_host: str
    smtp_port: int
    smtp_user: str
    smtp_to: str
    scan_interval_minutes: int
    exclude_middle_east: bool


class SettingsUpdate(BaseModel):
    smtp_host: str | None = None
    smtp_port: int | None = None
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_to: str | None = None
    scan_interval_minutes: int | None = None
    exclude_middle_east: bool | None = None


# --- Scraper Status ---

class ScraperStatusOut(BaseModel):
    is_running: bool
    last_scan_at: datetime | None
    next_scan_at: datetime | None
    routes_count: int
    last_error: str | None
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/schemas.py
git commit -m "feat: add Pydantic request/response schemas"
```

---

### Task 5: Airport seed data

**Files:**
- Create: `backend/app/seed.py`

- [ ] **Step 1: Write seed.py**

```python
from sqlalchemy.orm import Session
from app.models import Airport, AppSettings

AIRPORTS = [
    # Poland
    ("WAW", "Warsaw Chopin", "Poland", "poland"),
    ("KRK", "Kraków Balice", "Poland", "poland"),
    ("GDN", "Gdańsk Lech Wałęsa", "Poland", "poland"),
    ("WRO", "Wrocław Copernicus", "Poland", "poland"),
    ("KTW", "Katowice Pyrzowice", "Poland", "poland"),
    ("POZ", "Poznań Ławica", "Poland", "poland"),
    # Destinations
    ("BKK", "Bangkok Suvarnabhumi", "Thailand", "destination"),
    ("DMK", "Bangkok Don Mueang", "Thailand", "destination"),
    # European hubs
    ("BER", "Berlin Brandenburg", "Germany", "europe"),
    ("BUD", "Budapest Liszt Ferenc", "Hungary", "europe"),
    ("VIE", "Vienna Schwechat", "Austria", "europe"),
    ("PRG", "Prague Václav Havel", "Czech Republic", "europe"),
    # Scandinavia
    ("CPH", "Copenhagen Kastrup", "Denmark", "scandinavia"),
    ("ARN", "Stockholm Arlanda", "Sweden", "scandinavia"),
    ("OSL", "Oslo Gardermoen", "Norway", "scandinavia"),
    ("HEL", "Helsinki Vantaa", "Finland", "scandinavia"),
]

DEFAULT_SETTINGS = {
    "smtp_host": "smtp.gmail.com",
    "smtp_port": "587",
    "smtp_user": "",
    "smtp_password": "",
    "smtp_to": "",
    "scan_interval_minutes": "60",
    "exclude_middle_east": "false",
}


def seed_airports(db: Session) -> None:
    existing = {a.iata_code for a in db.query(Airport).all()}
    for iata, name, country, region in AIRPORTS:
        if iata not in existing:
            db.add(Airport(iata_code=iata, name=name, country=country, region=region, is_active=True))
    db.commit()


def seed_settings(db: Session) -> None:
    existing = {s.key for s in db.query(AppSettings).all()}
    for key, value in DEFAULT_SETTINGS.items():
        if key not in existing:
            db.add(AppSettings(key=key, value=value))
    db.commit()


def seed_all(db: Session) -> None:
    seed_airports(db)
    seed_settings(db)
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/seed.py
git commit -m "feat: add airport and settings seed data"
```

---

## Chunk 2: Scraper

### Task 6: Middle East layover filter

**Files:**
- Create: `backend/app/scraper/__init__.py`
- Create: `backend/app/scraper/filters.py`
- Create: `backend/tests/test_filters.py`

- [ ] **Step 1: Write failing test**

```python
# tests/test_filters.py
from app.scraper.filters import filter_middle_east_layovers


def test_filters_out_doha_layover():
    flights = [
        {"airline": "Qatar", "layovers": "DOH", "price": 1200},
        {"airline": "LOT", "layovers": "FRA", "price": 1500},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "LOT"


def test_filters_out_multiple_me_layovers():
    flights = [
        {"airline": "Emirates", "layovers": "DXB", "price": 1100},
        {"airline": "Etihad", "layovers": "AUH", "price": 1150},
        {"airline": "Finnair", "layovers": "HEL", "price": 1600},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "Finnair"


def test_keeps_all_when_no_me():
    flights = [
        {"airline": "LOT", "layovers": "FRA", "price": 1500},
        {"airline": "Finnair", "layovers": "HEL", "price": 1600},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 2


def test_handles_empty_layovers():
    flights = [
        {"airline": "Scoot", "layovers": "", "price": 1560},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1


def test_handles_multi_stop_with_me():
    flights = [
        {"airline": "Turkish", "layovers": "IST,DOH", "price": 1300},
        {"airline": "LOT", "layovers": "FRA,ZRH", "price": 1700},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "LOT"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && python -m pytest tests/test_filters.py -v`
Expected: FAIL — `ModuleNotFoundError`

- [ ] **Step 3: Write implementation**

```python
# app/scraper/__init__.py
```

```python
# app/scraper/filters.py
MIDDLE_EAST_AIRPORTS = {"DOH", "DXB", "AUH", "BAH", "MCT", "RUH", "AMM", "KWI"}


def filter_middle_east_layovers(flights: list[dict]) -> list[dict]:
    """Remove flights that have any layover at a Middle East airport."""
    result = []
    for flight in flights:
        layover_str = flight.get("layovers", "")
        if not layover_str:
            result.append(flight)
            continue
        layover_codes = {code.strip().upper() for code in layover_str.split(",")}
        if not layover_codes & MIDDLE_EAST_AIRPORTS:
            result.append(flight)
    return result
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend && python -m pytest tests/test_filters.py -v`
Expected: 5 tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/scraper/ backend/tests/test_filters.py
git commit -m "feat: add Middle East layover filter"
```

---

### Task 7: SerpAPI scraper

**Files:**
- Create: `backend/app/scraper/serpapi_scraper.py`
- Create: `backend/tests/test_serpapi_scraper.py`

- [ ] **Step 1: Write test with mocked SerpAPI response**

```python
# tests/test_serpapi_scraper.py
from app.scraper.serpapi_scraper import parse_serpapi_response


MOCK_RESPONSE = {
    "best_flights": [
        {
            "flights": [
                {
                    "departure_airport": {"id": "WAW"},
                    "arrival_airport": {"id": "DOH"},
                    "airline": "Qatar Airways",
                    "duration": 320,
                },
                {
                    "departure_airport": {"id": "DOH"},
                    "arrival_airport": {"id": "BKK"},
                    "airline": "Qatar Airways",
                    "duration": 420,
                },
            ],
            "price": 1247,
            "total_duration": 840,
            "layovers": [{"id": "DOH", "duration": 100}],
        }
    ],
    "other_flights": [
        {
            "flights": [
                {
                    "departure_airport": {"id": "WAW"},
                    "arrival_airport": {"id": "BKK"},
                    "airline": "Scoot",
                    "duration": 660,
                }
            ],
            "price": 1560,
            "total_duration": 660,
            "layovers": [],
        }
    ],
}


def test_parse_serpapi_response():
    flights = parse_serpapi_response(MOCK_RESPONSE, origin="WAW", destination="BKK")
    assert len(flights) == 2
    assert flights[0]["price"] == 1247
    assert flights[0]["airline"] == "Qatar Airways"
    assert flights[0]["layovers"] == "DOH"
    assert flights[0]["layover_count"] == 1
    assert flights[1]["price"] == 1560
    assert flights[1]["layovers"] == ""
    assert flights[1]["layover_count"] == 0


def test_parse_empty_response():
    flights = parse_serpapi_response({}, origin="WAW", destination="BKK")
    assert flights == []
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && python -m pytest tests/test_serpapi_scraper.py -v`
Expected: FAIL

- [ ] **Step 3: Write serpapi_scraper.py**

```python
import logging
from serpapi import GoogleSearch
from app.config import config

logger = logging.getLogger(__name__)


def parse_serpapi_response(data: dict, origin: str, destination: str) -> list[dict]:
    """Parse SerpAPI Google Flights response into flat flight dicts."""
    flights = []
    for group_key in ("best_flights", "other_flights"):
        for item in data.get(group_key, []):
            layover_ids = [lay.get("id", "") for lay in item.get("layovers", [])]
            segments = item.get("flights", [])
            airline = segments[0]["airline"] if segments else "Unknown"

            flights.append({
                "origin": origin,
                "destination": destination,
                "price": item.get("price", 0),
                "currency": "PLN",
                "airline": airline,
                "layovers": ",".join(layover_ids),
                "layover_count": len(layover_ids),
                "duration_minutes": item.get("total_duration", 0),
                "link": "",
            })
    return flights


def search_flights_serpapi(origin: str, destination: str, outbound_date: str, return_date: str | None = None) -> list[dict]:
    """Query SerpAPI Google Flights and return parsed results."""
    if not config.serpapi_key:
        logger.warning("SerpAPI key not configured, skipping")
        return []

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": destination,
        "outbound_date": outbound_date,
        "currency": "PLN",
        "hl": "pl",
        "api_key": config.serpapi_key,
        "type": "1" if return_date is None else "3",
    }
    if return_date:
        params["return_date"] = return_date

    try:
        search = GoogleSearch(params)
        data = search.get_dict()
        return parse_serpapi_response(data, origin, destination)
    except Exception as e:
        logger.error(f"SerpAPI error for {origin}->{destination}: {e}")
        return []
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend && python -m pytest tests/test_serpapi_scraper.py -v`
Expected: 2 tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/scraper/serpapi_scraper.py backend/tests/test_serpapi_scraper.py
git commit -m "feat: add SerpAPI scraper with parser"
```

---

### Task 8: Selenium fallback scraper

**Files:**
- Create: `backend/app/scraper/selenium_scraper.py`

- [ ] **Step 1: Write selenium_scraper.py**

Note: This module is harder to unit test (requires browser). We test it through integration tests or manual testing. The parsing logic is covered by serpapi tests since both produce the same output format.

```python
import logging
import time
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

logger = logging.getLogger(__name__)


def search_flights_selenium(origin: str, destination: str, outbound_date: str) -> list[dict]:
    """Fallback: scrape Google Flights using Selenium + undetected-chromedriver."""
    try:
        import undetected_chromedriver as uc
    except ImportError:
        logger.error("undetected-chromedriver not installed")
        return []

    flights = []
    driver = None
    try:
        options = uc.ChromeOptions()
        options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        driver = uc.Chrome(options=options)

        url = (
            f"https://www.google.com/travel/flights?q="
            f"Flights+from+{origin}+to+{destination}+on+{outbound_date}"
            f"&curr=PLN&hl=pl"
        )
        driver.get(url)
        time.sleep(5)

        # Wait for flight results to load
        WebDriverWait(driver, 15).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "[data-price]"))
        )

        result_elements = driver.find_elements(By.CSS_SELECTOR, "li[data-price]")
        for elem in result_elements[:20]:
            try:
                price_text = elem.get_attribute("data-price") or "0"
                price = int(price_text)

                airline_el = elem.find_elements(By.CSS_SELECTOR, "[data-airline]")
                airline = airline_el[0].text if airline_el else "Unknown"

                stops_el = elem.find_elements(By.CSS_SELECTOR, "[data-stops]")
                stops = int(stops_el[0].get_attribute("data-stops")) if stops_el else 0

                flights.append({
                    "origin": origin,
                    "destination": destination,
                    "price": price,
                    "currency": "PLN",
                    "airline": airline,
                    "layovers": "",
                    "layover_count": stops,
                    "duration_minutes": 0,
                    "link": "",
                })
            except Exception as e:
                logger.debug(f"Failed to parse flight element: {e}")
                continue

    except Exception as e:
        logger.error(f"Selenium scrape failed for {origin}->{destination}: {e}")
    finally:
        if driver:
            driver.quit()

    return flights
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/scraper/selenium_scraper.py
git commit -m "feat: add Selenium fallback scraper"
```

---

### Task 9: Hybrid scraper orchestrator

**Files:**
- Create: `backend/app/scraper/hybrid_scraper.py`
- Create: `backend/tests/test_hybrid_scraper.py`

- [ ] **Step 1: Write test**

```python
# tests/test_hybrid_scraper.py
from unittest.mock import patch
from app.scraper.hybrid_scraper import scrape_flights


def test_uses_serpapi_when_available():
    mock_flights = [{"origin": "WAW", "destination": "BKK", "price": 1247}]
    with patch("app.scraper.hybrid_scraper.search_flights_serpapi", return_value=mock_flights) as serpapi_mock:
        result = scrape_flights("WAW", "BKK", "2026-04-15")
        assert result == mock_flights
        serpapi_mock.assert_called_once()


def test_falls_back_to_selenium():
    selenium_flights = [{"origin": "WAW", "destination": "BKK", "price": 1300}]
    with (
        patch("app.scraper.hybrid_scraper.search_flights_serpapi", return_value=[]),
        patch("app.scraper.hybrid_scraper.search_flights_selenium", return_value=selenium_flights) as sel_mock,
    ):
        result = scrape_flights("WAW", "BKK", "2026-04-15")
        assert result == selenium_flights
        sel_mock.assert_called_once()
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && python -m pytest tests/test_hybrid_scraper.py -v`
Expected: FAIL

- [ ] **Step 3: Write hybrid_scraper.py**

```python
import logging
from app.scraper.serpapi_scraper import search_flights_serpapi
from app.scraper.selenium_scraper import search_flights_selenium

logger = logging.getLogger(__name__)


def scrape_flights(origin: str, destination: str, outbound_date: str) -> list[dict]:
    """Try SerpAPI first, fall back to Selenium if no results."""
    logger.info(f"Scraping {origin} -> {destination} on {outbound_date}")

    flights = search_flights_serpapi(origin, destination, outbound_date)
    if flights:
        logger.info(f"SerpAPI returned {len(flights)} flights for {origin}->{destination}")
        return flights

    logger.info(f"SerpAPI returned no results, trying Selenium for {origin}->{destination}")
    flights = search_flights_selenium(origin, destination, outbound_date)
    logger.info(f"Selenium returned {len(flights)} flights for {origin}->{destination}")
    return flights
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend && python -m pytest tests/test_hybrid_scraper.py -v`
Expected: 2 tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/scraper/hybrid_scraper.py backend/tests/test_hybrid_scraper.py
git commit -m "feat: add hybrid scraper orchestrator"
```

---

### Task 10: Email notifications (must be before scheduler — scheduler imports email_service)

**Files:**
- Create: `backend/app/notifications/__init__.py`
- Create: `backend/app/notifications/templates.py`
- Create: `backend/app/notifications/email_service.py`
- Create: `backend/tests/test_email_service.py`

- [ ] **Step 1: Write test**

```python
# tests/test_email_service.py
from unittest.mock import patch, MagicMock
from app.notifications.templates import build_alert_html


def test_build_alert_html_contains_price():
    html = build_alert_html(
        origin="WAW",
        destination="BKK",
        price=1247,
        airline="Qatar Airways",
        max_price=1500,
    )
    assert "1247" in html or "1,247" in html
    assert "WAW" in html
    assert "BKK" in html
    assert "Qatar Airways" in html


def test_build_alert_html_calculates_savings():
    html = build_alert_html(origin="WAW", destination="BKK", price=1000, airline="LOT", max_price=2000)
    assert "50%" in html


def test_send_alert_email_with_smtp():
    from app.models import Alert
    alert = MagicMock(spec=Alert)
    alert.origin = "WAW"
    alert.destination = "BKK"
    alert.max_price = 1500

    flight = {"origin": "WAW", "destination": "BKK", "price": 1247, "airline": "Qatar Airways"}

    # Mock DB settings
    db = MagicMock()
    from app.models import AppSettings
    settings = {"smtp_host": "smtp.test.com", "smtp_port": "587", "smtp_user": "a@b.com", "smtp_password": "pass", "smtp_to": "c@d.com"}
    def mock_filter_by(key):
        mock_result = MagicMock()
        mock_result.first.return_value = MagicMock(value=settings.get(key, ""))
        return mock_result
    db.query.return_value.filter_by = mock_filter_by

    with patch("app.notifications.email_service.smtplib") as mock_smtp:
        mock_server = MagicMock()
        mock_smtp.SMTP.return_value.__enter__ = MagicMock(return_value=mock_server)
        mock_smtp.SMTP.return_value.__exit__ = MagicMock(return_value=False)

        from app.notifications.email_service import send_alert_email
        result = send_alert_email(alert, flight, db)
        assert result is True
        mock_server.send_message.assert_called_once()
```

- [ ] **Step 2: Run to verify fail**

Run: `cd backend && python -m pytest tests/test_email_service.py -v`
Expected: FAIL — ModuleNotFoundError

- [ ] **Step 3: Write templates.py**

```python
# app/notifications/templates.py


def build_alert_html(origin: str, destination: str, price: float, airline: str, max_price: float) -> str:
    savings_pct = round((1 - price / max_price) * 100) if max_price > 0 else 0
    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family:'Segoe UI',Arial,sans-serif;background:#0A0A0F;color:#E2E8F0;padding:32px;">
      <div style="max-width:500px;margin:0 auto;background:#111118;border-radius:12px;padding:32px;border:1px solid rgba(59,130,246,0.2);">
        <h1 style="color:#3B82F6;font-size:20px;margin:0 0 8px;">Tani lot znaleziony!</h1>
        <p style="color:#64748B;margin:0 0 24px;font-size:14px;">{origin} → {destination}</p>

        <div style="background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.3);border-radius:8px;padding:20px;text-align:center;margin-bottom:20px;">
          <div style="font-size:36px;font-weight:bold;color:#22C55E;">{price:,.0f} PLN</div>
          <div style="color:#22C55E;font-size:14px;margin-top:4px;">↓ {savings_pct}% poniżej progu ({max_price:,.0f} PLN)</div>
        </div>

        <table style="width:100%;font-size:14px;color:#94A3B8;">
          <tr><td style="padding:8px 0;">Linia</td><td style="text-align:right;color:#E2E8F0;">{airline}</td></tr>
          <tr><td style="padding:8px 0;">Trasa</td><td style="text-align:right;color:#E2E8F0;">{origin} → {destination}</td></tr>
        </table>

        <a href="https://www.google.com/travel/flights?q=Flights+from+{origin}+to+{destination}&curr=PLN"
           style="display:block;text-align:center;background:#3B82F6;color:white;padding:14px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:24px;">
          Zobacz loty na Google Flights
        </a>
      </div>
    </body>
    </html>
    """
```

- [ ] **Step 4: Write email_service.py**

```python
# app/notifications/email_service.py
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from sqlalchemy.orm import Session

from app.models import Alert, AppSettings
from app.notifications.templates import build_alert_html

logger = logging.getLogger(__name__)


def _get_setting(db: Session, key: str) -> str:
    setting = db.query(AppSettings).filter_by(key=key).first()
    return setting.value if setting else ""


def send_alert_email(alert: Alert, flight: dict, db: Session) -> bool:
    """Send a price alert email for a cheap flight."""
    smtp_host = _get_setting(db, "smtp_host")
    smtp_port = int(_get_setting(db, "smtp_port") or "587")
    smtp_user = _get_setting(db, "smtp_user")
    smtp_password = _get_setting(db, "smtp_password")
    smtp_to = _get_setting(db, "smtp_to")

    if not all([smtp_host, smtp_user, smtp_password, smtp_to]):
        logger.warning("SMTP not configured, skipping email")
        return False

    html = build_alert_html(
        origin=flight["origin"],
        destination=flight["destination"],
        price=flight["price"],
        airline=flight.get("airline", "Unknown"),
        max_price=alert.max_price,
    )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"Tani lot! {flight['origin']}->{flight['destination']} za {flight['price']:.0f} PLN"
    msg["From"] = smtp_user
    msg["To"] = smtp_to
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        logger.info(f"Alert email sent: {flight['origin']}->{flight['destination']} at {flight['price']} PLN")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False
```

- [ ] **Step 5: Create app/notifications/__init__.py (empty)**

- [ ] **Step 6: Run tests**

Run: `cd backend && python -m pytest tests/test_email_service.py -v`
Expected: 3 tests PASS

- [ ] **Step 7: Commit**

```bash
git add backend/app/notifications/ backend/tests/test_email_service.py
git commit -m "feat: add email notification service with HTML templates"
```

---

### Task 11: Scheduler

**Files:**
- Create: `backend/app/scraper/scheduler.py`

- [ ] **Step 1: Write scheduler.py**

```python
import logging
from datetime import datetime, date, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Flight, PriceHistory, Airport, Alert, AppSettings
from app.scraper.hybrid_scraper import scrape_flights
from app.scraper.filters import filter_middle_east_layovers
logger = logging.getLogger(__name__)

DESTINATIONS = ["BKK", "DMK"]

scheduler = BackgroundScheduler()

# Shared state for status endpoint
scraper_state = {
    "is_running": False,
    "last_scan_at": None,
    "last_error": None,
}


def get_setting(db: Session, key: str, default: str = "") -> str:
    setting = db.query(AppSettings).filter_by(key=key).first()
    return setting.value if setting else default


def run_scan() -> None:
    """Execute one full scan cycle across all active airports."""
    scraper_state["is_running"] = True
    db = SessionLocal()

    try:
        airports = db.query(Airport).filter_by(is_active=True).all()
        exclude_me = get_setting(db, "exclude_middle_east", "false") == "true"
        alerts = db.query(Alert).filter_by(is_active=True).all()

        # Generate dates to search: next 30 days (days 1,3,7,14,21,28)
        today = date.today()
        search_dates = [today + timedelta(days=d) for d in [1, 3, 7, 14, 21, 28]]

        from app.notifications.email_service import send_alert_email

        for airport in airports:
          for dest in DESTINATIONS:
            all_flights_for_route = []

            for search_date in search_dates:
                date_str = search_date.isoformat()
                flights = scrape_flights(airport.iata_code, dest, date_str)

                if exclude_me:
                    flights = filter_middle_east_layovers(flights)

                for f in flights:
                    flight = Flight(
                        origin=f["origin"],
                        destination=dest,
                        price=f["price"],
                        currency=f.get("currency", "PLN"),
                        airline=f.get("airline", "Unknown"),
                        departure_date=search_date,
                        layovers=f.get("layovers", ""),
                        layover_count=f.get("layover_count", 0),
                        duration_minutes=f.get("duration_minutes"),
                        link=f.get("link", ""),
                        scraped_at=datetime.utcnow(),
                    )
                    db.add(flight)
                    all_flights_for_route.append(f)

            # Update price history for this route
            if all_flights_for_route:
                prices = [f["price"] for f in all_flights_for_route if f["price"] > 0]
                if prices:
                    history = PriceHistory(
                        origin=airport.iata_code,
                        destination=dest,
                        min_price=min(prices),
                        avg_price=sum(prices) / len(prices),
                        max_price=max(prices),
                        sample_count=len(prices),
                        recorded_date=today,
                    )
                    db.add(history)

            # Check alerts
            for alert in alerts:
                if alert.origin != airport.iata_code:
                    continue
                cheap = [f for f in all_flights_for_route if f["price"] <= alert.max_price and f["price"] > 0]
                if cheap:
                    cheapest = min(cheap, key=lambda x: x["price"])
                    send_alert_email(alert, cheapest, db)
                    alert.last_triggered_at = datetime.utcnow()

        db.commit()
        scraper_state["last_scan_at"] = datetime.utcnow()
        scraper_state["last_error"] = None
        logger.info("Scan cycle completed successfully")

    except Exception as e:
        logger.error(f"Scan cycle failed: {e}")
        scraper_state["last_error"] = str(e)
        db.rollback()
    finally:
        scraper_state["is_running"] = False
        db.close()


def start_scheduler(interval_minutes: int = 60) -> None:
    """Start the background scheduler."""
    scheduler.add_job(run_scan, "interval", minutes=interval_minutes, id="flight_scan", replace_existing=True)
    scheduler.start()
    logger.info(f"Scheduler started: scanning every {interval_minutes} minutes")


def stop_scheduler() -> None:
    scheduler.shutdown(wait=False)
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/scraper/scheduler.py
git commit -m "feat: add APScheduler flight scan scheduler"
```

---

## Chunk 3: API Endpoints

### Task 12: API router and flight endpoints

**Files:**
- Create: `backend/app/api/__init__.py`
- Create: `backend/app/api/router.py`
- Create: `backend/app/api/flights.py`
- Create: `backend/tests/test_api_flights.py`

- [ ] **Step 1: Write test**

```python
# tests/test_api_flights.py
from datetime import datetime, date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.models import Flight, PriceHistory


def get_test_app():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine)

    from app.api.router import create_app
    app = create_app()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Seed test data
    db = TestSession()
    db.add(Flight(origin="WAW", destination="BKK", price=1247, airline="Qatar", departure_date=date(2026, 4, 15), layovers="DOH", layover_count=1, scraped_at=datetime.utcnow()))
    db.add(Flight(origin="KRK", destination="BKK", price=1389, airline="Turkish", departure_date=date(2026, 4, 18), layovers="IST", layover_count=1, scraped_at=datetime.utcnow()))
    db.add(PriceHistory(origin="WAW", destination="BKK", min_price=1247, avg_price=1500, max_price=1800, sample_count=5, recorded_date=date(2026, 3, 30)))
    db.commit()
    db.close()

    return TestClient(app)


def test_get_cheapest_flights():
    client = get_test_app()
    resp = client.get("/flights/cheapest")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    assert data[0]["price"] <= data[1]["price"]


def test_get_cheapest_flights_with_origin_filter():
    client = get_test_app()
    resp = client.get("/flights/cheapest?origin=WAW")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["origin"] == "WAW"


def test_get_price_history():
    client = get_test_app()
    resp = client.get("/flights/history?origin=WAW&destination=BKK&period=7d")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) >= 1
    assert data[0]["min_price"] == 1247
```

- [ ] **Step 2: Run to verify fail**

Run: `cd backend && python -m pytest tests/test_api_flights.py -v`
Expected: FAIL

- [ ] **Step 3: Write flights.py**

```python
# app/api/flights.py
from datetime import date, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models import Flight, PriceHistory
from app.schemas import FlightOut, PriceHistoryOut

router = APIRouter(prefix="/flights", tags=["flights"])


@router.get("/cheapest", response_model=list[FlightOut])
def get_cheapest_flights(
    origin: str | None = Query(None),
    max_price: float | None = Query(None),
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Flight).order_by(Flight.price.asc())
    if origin:
        query = query.filter(Flight.origin == origin.upper())
    if max_price:
        query = query.filter(Flight.price <= max_price)
    return query.limit(limit).all()


@router.get("/history", response_model=list[PriceHistoryOut])
def get_price_history(
    origin: str = Query(...),
    destination: str = Query("BKK"),
    period: str = Query("7d"),
    db: Session = Depends(get_db),
):
    days = int(period.replace("d", "")) if period.endswith("d") else 7
    since = date.today() - timedelta(days=days)
    return (
        db.query(PriceHistory)
        .filter(
            PriceHistory.origin == origin.upper(),
            PriceHistory.destination == destination.upper(),
            PriceHistory.recorded_date >= since,
        )
        .order_by(PriceHistory.recorded_date.asc())
        .all()
    )
```

- [ ] **Step 4: Write router.py**

```python
# app/api/router.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.flights import router as flights_router


def create_app() -> FastAPI:
    app = FastAPI(title="Cheap Flights API", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(flights_router)

    return app
```

```python
# app/api/__init__.py
```

- [ ] **Step 5: Run tests**

Run: `cd backend && python -m pytest tests/test_api_flights.py -v`
Expected: 3 tests PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/api/ backend/tests/test_api_flights.py
git commit -m "feat: add flight API endpoints with tests"
```

---

### Task 13: Alert endpoints

**Files:**
- Create: `backend/app/api/alerts.py`
- Create: `backend/tests/test_api_alerts.py`

- [ ] **Step 1: Write test**

```python
# tests/test_api_alerts.py
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.api.router import create_app


def get_test_client():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine)
    app = create_app()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_create_and_list_alerts():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "destination": "BKK", "max_price": 1500})
    assert resp.status_code == 200
    alert = resp.json()
    assert alert["max_price"] == 1500

    resp = client.get("/alerts")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_delete_alert():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "max_price": 1500})
    alert_id = resp.json()["id"]

    resp = client.delete(f"/alerts/{alert_id}")
    assert resp.status_code == 200

    resp = client.get("/alerts")
    assert len(resp.json()) == 0


def test_toggle_alert():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "max_price": 1500})
    alert_id = resp.json()["id"]

    resp = client.patch(f"/alerts/{alert_id}/toggle")
    assert resp.status_code == 200
    assert resp.json()["is_active"] is False
```

- [ ] **Step 2: Run to verify fail**

Run: `cd backend && python -m pytest tests/test_api_alerts.py -v`
Expected: FAIL

- [ ] **Step 3: Write alerts.py**

```python
# app/api/alerts.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Alert
from app.schemas import AlertCreate, AlertOut

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertOut])
def list_alerts(db: Session = Depends(get_db)):
    return db.query(Alert).all()


@router.post("", response_model=AlertOut)
def create_alert(data: AlertCreate, db: Session = Depends(get_db)):
    alert = Alert(origin=data.origin.upper(), destination=data.destination.upper(), max_price=data.max_price)
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


@router.delete("/{alert_id}")
def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    db.delete(alert)
    db.commit()
    return {"ok": True}


@router.patch("/{alert_id}/toggle", response_model=AlertOut)
def toggle_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_active = not alert.is_active
    db.commit()
    db.refresh(alert)
    return alert
```

- [ ] **Step 4: Register in router.py**

Add to `app/api/router.py`:
```python
from app.api.alerts import router as alerts_router
# ... inside create_app():
app.include_router(alerts_router)
```

- [ ] **Step 5: Run tests**

Run: `cd backend && python -m pytest tests/test_api_alerts.py -v`
Expected: 3 tests PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/api/alerts.py backend/tests/test_api_alerts.py backend/app/api/router.py
git commit -m "feat: add alert CRUD API endpoints"
```

---

### Task 14: Routes (airports) endpoints

**Files:**
- Create: `backend/app/api/routes.py`
- Create: `backend/tests/test_api_routes.py`

- [ ] **Step 1: Write test**

```python
# tests/test_api_routes.py
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.models import Airport
from app.api.router import create_app


def get_test_client():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine)
    app = create_app()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    db = TestSession()
    db.add(Airport(iata_code="WAW", name="Warsaw", country="Poland", region="poland", is_active=True))
    db.add(Airport(iata_code="KRK", name="Krakow", country="Poland", region="poland", is_active=False))
    db.commit()
    db.close()

    return TestClient(app)


def test_list_airports():
    client = get_test_client()
    resp = client.get("/routes")
    assert resp.status_code == 200
    assert len(resp.json()) == 2


def test_toggle_airport():
    client = get_test_client()
    resp = client.patch("/routes/WAW/toggle")
    assert resp.status_code == 200
    assert resp.json()["is_active"] is False
```

- [ ] **Step 2: Run to verify fail**

Run: `cd backend && python -m pytest tests/test_api_routes.py -v`
Expected: FAIL

- [ ] **Step 3: Write routes.py**

```python
# app/api/routes.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Airport
from app.schemas import AirportOut

router = APIRouter(prefix="/routes", tags=["routes"])


@router.get("", response_model=list[AirportOut])
def list_airports(db: Session = Depends(get_db)):
    return db.query(Airport).order_by(Airport.region, Airport.iata_code).all()


@router.patch("/{iata_code}/toggle", response_model=AirportOut)
def toggle_airport(iata_code: str, db: Session = Depends(get_db)):
    airport = db.get(Airport, iata_code.upper())
    if not airport:
        raise HTTPException(status_code=404, detail="Airport not found")
    airport.is_active = not airport.is_active
    db.commit()
    db.refresh(airport)
    return airport
```

- [ ] **Step 4: Register in router.py, run tests**

Add `from app.api.routes import router as routes_router` and `app.include_router(routes_router)` to router.py.

Run: `cd backend && python -m pytest tests/test_api_routes.py -v`
Expected: 2 tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/routes.py backend/tests/test_api_routes.py backend/app/api/router.py
git commit -m "feat: add airport/route management endpoints"
```

---

### Task 15: Settings and scraper status endpoints

**Files:**
- Create: `backend/app/api/settings.py`
- Create: `backend/app/api/scraper_status.py`
- Create: `backend/tests/test_api_settings.py`

- [ ] **Step 1: Write test**

```python
# tests/test_api_settings.py
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.models import AppSettings
from app.api.router import create_app


def get_test_client():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine)
    app = create_app()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Seed default settings
    db = TestSession()
    for key, val in [("smtp_host", "smtp.gmail.com"), ("smtp_port", "587"), ("smtp_user", ""), ("smtp_to", ""), ("scan_interval_minutes", "60"), ("exclude_middle_east", "false")]:
        db.add(AppSettings(key=key, value=val))
    db.commit()
    db.close()

    return TestClient(app)


def test_get_settings():
    client = get_test_client()
    resp = client.get("/settings")
    assert resp.status_code == 200
    data = resp.json()
    assert data["smtp_host"] == "smtp.gmail.com"
    assert data["scan_interval_minutes"] == 60
    assert data["exclude_middle_east"] is False


def test_update_settings():
    client = get_test_client()
    resp = client.put("/settings", json={"smtp_host": "smtp.test.com", "exclude_middle_east": True})
    assert resp.status_code == 200
    data = resp.json()
    assert data["smtp_host"] == "smtp.test.com"
    assert data["exclude_middle_east"] is True
```

- [ ] **Step 2: Run to verify fail**

Run: `cd backend && python -m pytest tests/test_api_settings.py -v`
Expected: FAIL

- [ ] **Step 3: Write settings.py**

```python
# app/api/settings.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AppSettings
from app.schemas import SettingsOut, SettingsUpdate

router = APIRouter(prefix="/settings", tags=["settings"])

SETTING_KEYS = ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_to", "scan_interval_minutes", "exclude_middle_east"]


def _get(db: Session, key: str) -> str:
    s = db.query(AppSettings).filter_by(key=key).first()
    return s.value if s else ""


@router.get("", response_model=SettingsOut)
def get_settings(db: Session = Depends(get_db)):
    return SettingsOut(
        smtp_host=_get(db, "smtp_host"),
        smtp_port=int(_get(db, "smtp_port") or "587"),
        smtp_user=_get(db, "smtp_user"),
        smtp_to=_get(db, "smtp_to"),
        scan_interval_minutes=int(_get(db, "scan_interval_minutes") or "60"),
        exclude_middle_east=_get(db, "exclude_middle_east") == "true",
    )


@router.put("", response_model=SettingsOut)
def update_settings(data: SettingsUpdate, db: Session = Depends(get_db)):
    updates = data.model_dump(exclude_none=True)
    for key, value in updates.items():
        setting = db.query(AppSettings).filter_by(key=key).first()
        str_value = str(value).lower() if isinstance(value, bool) else str(value)
        if setting:
            setting.value = str_value
        else:
            db.add(AppSettings(key=key, value=str_value))
    db.commit()
    return get_settings(db)
```

- [ ] **Step 2: Write scraper_status.py**

```python
# app/api/scraper_status.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Airport
from app.schemas import ScraperStatusOut
from app.scraper.scheduler import scraper_state, scheduler

router = APIRouter(tags=["scraper"])


@router.get("/scraper/status", response_model=ScraperStatusOut)
def get_scraper_status(db: Session = Depends(get_db)):
    job = scheduler.get_job("flight_scan")
    next_run = job.next_run_time if job else None
    routes_count = db.query(Airport).filter_by(is_active=True).count()

    return ScraperStatusOut(
        is_running=scraper_state["is_running"],
        last_scan_at=scraper_state["last_scan_at"],
        next_scan_at=next_run,
        routes_count=routes_count,
        last_error=scraper_state["last_error"],
    )
```

- [ ] **Step 7: Write full final router.py** (replaces incremental edits)

```python
# app/api/router.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.flights import router as flights_router
from app.api.alerts import router as alerts_router
from app.api.routes import router as routes_router
from app.api.settings import router as settings_router
from app.api.scraper_status import router as scraper_status_router


def create_app() -> FastAPI:
    app = FastAPI(title="Cheap Flights API", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(flights_router)
    app.include_router(alerts_router)
    app.include_router(routes_router)
    app.include_router(settings_router)
    app.include_router(scraper_status_router)

    return app
```

- [ ] **Step 8: Run all tests**

Run: `cd backend && python -m pytest tests/test_api_settings.py -v`
Expected: 2 tests PASS

- [ ] **Step 9: Commit**

```bash
git add backend/app/api/ backend/tests/test_api_settings.py
git commit -m "feat: add settings and scraper status endpoints with tests"
```

---

### Task 16: Main entry point

**Files:**
- Create: `backend/main.py`

- [ ] **Step 1: Write main.py**

```python
import logging
from contextlib import asynccontextmanager

from app.api.router import create_app
from app.database import engine, SessionLocal, Base
from app.seed import seed_all
from app.scraper.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app):
    # Startup
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_all(db)
    db.close()
    logger.info("Database initialized and seeded")
    start_scheduler()

    yield

    # Shutdown
    stop_scheduler()


app = create_app()
app.router.lifespan_context = lifespan

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
```

- [ ] **Step 2: Test startup**

Run: `cd backend && python main.py`
Expected: Server starts on http://127.0.0.1:8000, logs show "Database initialized and seeded" and "Scheduler started"

- [ ] **Step 3: Verify API docs**

Open: http://localhost:8000/docs
Expected: Swagger UI with all endpoints listed

- [ ] **Step 4: Commit**

```bash
git add backend/main.py
git commit -m "feat: add main entry point with lifespan startup"
```

---

## Chunk 5: Frontend Foundation

### Task 17: Next.js project setup

**Files:**
- Create: `frontend/` (via create-next-app)

- [ ] **Step 1: Scaffold Next.js project**

Run: `cd "C:/Users/domin/PhpstormProjects/cheap-flights" && npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm`
Expected: Project created successfully

- [ ] **Step 2: Install additional dependencies**

Run: `cd frontend && npm install recharts lucide-react`

- [ ] **Step 3: Initialize shadcn/ui**

Run: `cd frontend && npx shadcn@latest init -d`

- [ ] **Step 4: Add shadcn components**

Run: `cd frontend && npx shadcn@latest add table card button dialog input label select badge switch tabs`

- [ ] **Step 5: Commit**

```bash
git add frontend/
git commit -m "feat: scaffold Next.js frontend with shadcn/ui"
```

---

### Task 18: Design system setup (fonts, theme, globals)

**Files:**
- Modify: `frontend/app/globals.css`
- Modify: `frontend/tailwind.config.ts`

- [ ] **Step 1: Update globals.css with dark OLED theme**

Replace `frontend/app/globals.css` with design system colors. Set dark mode as default. Import Fira Sans + Fira Code from Google Fonts.

Key CSS variables:
```
--background: #0A0A0F
--foreground: #E2E8F0
--card: #111118
--primary: #3B82F6
--success: #22C55E
--warning: #F59E0B
--accent: #A855F7
--muted: #64748B
--border: rgba(255,255,255,0.06)
```

- [ ] **Step 2: Update tailwind.config.ts**

Extend theme with Fira Sans/Code font families and custom colors from design system.

- [ ] **Step 3: Commit**

```bash
git add frontend/app/globals.css frontend/tailwind.config.ts
git commit -m "feat: configure dark OLED theme and typography"
```

---

### Task 19: API client and TypeScript types

**Files:**
- Create: `frontend/lib/api.ts`
- Create: `frontend/lib/types.ts`
- Create: `frontend/lib/constants.ts`

- [ ] **Step 1: Write types.ts**

TypeScript interfaces matching all Pydantic schemas: `Flight`, `PriceHistory`, `Alert`, `Airport`, `Settings`, `ScraperStatus`.

- [ ] **Step 2: Write api.ts**

Fetch wrapper with `BASE_URL = "http://localhost:8000"`. Functions: `getFlights()`, `getPriceHistory()`, `getAlerts()`, `createAlert()`, `deleteAlert()`, `toggleAlert()`, `getAirports()`, `toggleAirport()`, `getSettings()`, `updateSettings()`, `getScraperStatus()`.

- [ ] **Step 3: Write constants.ts**

```typescript
export const MIDDLE_EAST_CODES = ["DOH", "DXB", "AUH", "BAH", "MCT", "RUH", "AMM", "KWI"];
export const REGIONS = { poland: "Polska", europe: "Europa", scandinavia: "Skandynawia" } as const;
```

- [ ] **Step 4: Commit**

```bash
git add frontend/lib/
git commit -m "feat: add API client, types, and constants"
```

---

### Task 20: Sidebar component

**Files:**
- Create: `frontend/components/sidebar.tsx`

- [ ] **Step 1: Build sidebar**

Sidebar with:
- "CheapFlights" logo text in primary blue
- Navigation links: Dashboard, Historia cen, Alerty, Trasy, Ustawienia (using Lucide icons: LayoutDashboard, TrendingDown, Bell, Map, Settings)
- Active state: blue left border + blue bg highlight
- Scraper status indicator at bottom (green dot when active)
- Uses Next.js `usePathname()` for active detection
- Collapsible on mobile (responsive)

- [ ] **Step 2: Commit**

```bash
git add frontend/components/sidebar.tsx
git commit -m "feat: add navigation sidebar component"
```

---

### Task 21: Root layout with sidebar

**Files:**
- Modify: `frontend/app/layout.tsx`

- [ ] **Step 1: Update layout.tsx**

- Import Fira Sans + Fira Code via `next/font/google`
- Dark background (#0A0A0F) on body
- Flex layout: Sidebar on left, main content area fills rest
- Main area has padding and max-width

- [ ] **Step 2: Commit**

```bash
git add frontend/app/layout.tsx
git commit -m "feat: add root layout with sidebar and fonts"
```

---

## Chunk 6: Frontend Pages

### Task 22: Reusable components (stat-card, flights-table, price-chart, scraper-status)

**Files:**
- Create: `frontend/components/stat-card.tsx`
- Create: `frontend/components/flights-table.tsx`
- Create: `frontend/components/price-chart.tsx`
- Create: `frontend/components/scraper-status.tsx`

- [ ] **Step 1: Write stat-card.tsx**

Reusable card: icon, label, value (Fira Code), subtitle, change indicator (green ↓ / amber ↑). Border color prop.

- [ ] **Step 2: Write flights-table.tsx**

shadcn Table component displaying flights: Route, Airline, Date, Layovers, Price. Price colored green if below average. Sorted by price ascending. Accepts `flights: Flight[]` prop. Includes a client-side toggle switch to hide flights with Middle East layovers (DOH, DXB, AUH, BAH, MCT, RUH, AMM, KWI) using constants from `lib/constants.ts`.

- [ ] **Step 3: Write price-chart.tsx**

Recharts AreaChart/LineChart. Props: `data: PriceHistory[]`, `period: string`. Blue gradient fill. Tooltip showing date + min/avg/max prices. Time range selector (7d/30d/90d).

- [ ] **Step 4: Write scraper-status.tsx**

Small indicator component: green pulsing dot when running, gray when idle. Shows "Ostatni skan: X min temu" and "Następny: za Y min".

- [ ] **Step 5: Commit**

```bash
git add frontend/components/
git commit -m "feat: add reusable dashboard components"
```

---

### Task 23: Dashboard page

**Files:**
- Modify: `frontend/app/page.tsx`

- [ ] **Step 1: Build dashboard page**

- 4 stat cards in grid (lowest price, avg price, active alerts, scanned routes)
- Price history chart (default: WAW→BKK, 7d)
- Cheapest flights table (top 20)
- All data fetched client-side with `useEffect` + `useState`
- Loading skeletons while fetching

- [ ] **Step 2: Commit**

```bash
git add frontend/app/page.tsx
git commit -m "feat: add dashboard page"
```

---

### Task 24: Price History page

**Files:**
- Create: `frontend/app/price-history/page.tsx`

- [ ] **Step 1: Build price history page**

- Route selector dropdown (all active airports → BKK)
- Period tabs: 7d / 30d / 90d
- Large AreaChart with gradient fill
- Stats below chart: min, avg, max, trend direction
- Table of daily price snapshots below chart

- [ ] **Step 2: Commit**

```bash
git add frontend/app/price-history/
git commit -m "feat: add price history page"
```

---

### Task 25: Alerts page

**Files:**
- Create: `frontend/app/alerts/page.tsx`
- Create: `frontend/components/alert-form.tsx`

- [ ] **Step 1: Build alert form dialog**

shadcn Dialog with form: origin select (dropdown of airports), destination (BKK default), max price input. Create/Edit mode.

- [ ] **Step 2: Build alerts page**

- List of alerts as cards: route, max price, active/inactive badge, last triggered date
- Toggle switch per alert (active/inactive)
- Delete button with confirmation
- "Dodaj alert" button opens dialog
- Empty state when no alerts

- [ ] **Step 3: Commit**

```bash
git add frontend/app/alerts/ frontend/components/alert-form.tsx
git commit -m "feat: add alerts management page"
```

---

### Task 26: Routes page

**Files:**
- Create: `frontend/app/routes/page.tsx`
- Create: `frontend/components/route-card.tsx`

- [ ] **Step 1: Build route-card.tsx**

Card with airport IATA code (large), name, country, region badge, toggle switch (active/inactive).

- [ ] **Step 2: Build routes page**

- Airports grouped by region (Polska, Europa, Skandynawia)
- Grid of route cards
- Toggle switches to enable/disable airports
- Middle East filter toggle at the top (prominent switch)

- [ ] **Step 3: Commit**

```bash
git add frontend/app/routes/ frontend/components/route-card.tsx
git commit -m "feat: add routes/airports management page"
```

---

### Task 27: Settings page

**Files:**
- Create: `frontend/app/settings/page.tsx`

- [ ] **Step 1: Build settings page**

Sections:
- **SMTP Configuration:** host, port, user, password (masked), recipient email — form with Save button
- **Scan Settings:** interval selector (15m/30m/1h/2h/4h)
- **Test:** "Wyślij testowy email" button

- [ ] **Step 2: Commit**

```bash
git add frontend/app/settings/
git commit -m "feat: add settings page"
```

---

### Task 28: Final integration test

- [ ] **Step 1: Start backend**

Run: `cd backend && python main.py`

- [ ] **Step 2: Start frontend**

Run: `cd frontend && npm run dev`

- [ ] **Step 3: Verify all pages load**

Open http://localhost:3000 — verify:
- Dashboard loads with empty data (no scrapes yet)
- Sidebar navigation works
- Routes page shows 14 seeded airports
- Alerts page shows empty state
- Settings page shows default SMTP values

- [ ] **Step 4: Trigger manual scan**

Configure SerpAPI key in .env, restart backend. Wait for first scan or add a manual trigger endpoint.

- [ ] **Step 5: Verify data flow**

After scan completes: dashboard shows flights, price history chart has data points.

> **Note:** Daily digest email (TOP 5 cheapest flights from last 24h) is deferred to v1.1. The scheduler and email infrastructure supports it — just needs an additional scheduler job and template.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: complete cheap flights application v1.0"
```
