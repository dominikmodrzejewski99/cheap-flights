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
    booking_token: str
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
    api_calls_used: int = 0
