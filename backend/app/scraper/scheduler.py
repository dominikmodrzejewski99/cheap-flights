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
    "api_calls_used": 0,
}


def get_setting(db: Session, key: str, default: str = "") -> str:
    setting = db.query(AppSettings).filter_by(key=key).first()
    return setting.value if setting else default


def scan_route(origin: str, destination: str, search_dates: list[date], exclude_me: bool, db: Session) -> list[dict]:
    """Scan a single origin->destination route for given dates. Returns all found flights."""
    all_flights = []

    for search_date in search_dates:
        date_str = search_date.isoformat()
        flights = scrape_flights(origin, destination, date_str)
        scraper_state["api_calls_used"] += 1

        if exclude_me:
            flights = filter_middle_east_layovers(flights)

        for f in flights:
            flight = Flight(
                origin=f["origin"],
                destination=destination,
                price=f["price"],
                currency=f.get("currency", "PLN"),
                airline=f.get("airline", "Unknown"),
                departure_date=search_date,
                layovers=f.get("layovers", ""),
                layover_count=f.get("layover_count", 0),
                duration_minutes=f.get("duration_minutes"),
                booking_token=f.get("booking_token", ""),
                link=f.get("link", ""),
                scraped_at=datetime.utcnow(),
            )
            db.add(flight)
            all_flights.append(f)

    return all_flights


def run_scan() -> None:
    """Execute one full scan cycle across all active airports."""
    scraper_state["is_running"] = True
    db = SessionLocal()

    try:
        airports = db.query(Airport).filter_by(is_active=True).all()
        origins = [a for a in airports if a.region != "destination"]
        exclude_me = get_setting(db, "exclude_middle_east", "false") == "true"
        alerts = db.query(Alert).filter_by(is_active=True).all()

        # Only 2 dates to conserve API calls: ~1 week out + ~1 month out
        today = date.today()
        search_dates = [today + timedelta(days=7), today + timedelta(days=30)]

        api_calls_estimate = len(origins) * len(DESTINATIONS) * len(search_dates)
        logger.info(f"Starting scan: {len(origins)} origins x {len(DESTINATIONS)} dests x {len(search_dates)} dates = {api_calls_estimate} API calls")

        from app.notifications.email_service import send_alert_email

        for airport in origins:
            for dest in DESTINATIONS:
                all_flights_for_route = scan_route(airport.iata_code, dest, search_dates, exclude_me, db)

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
        logger.info(f"Scan completed. API calls this session: {scraper_state['api_calls_used']}")

    except Exception as e:
        logger.error(f"Scan cycle failed: {e}")
        scraper_state["last_error"] = str(e)
        db.rollback()
    finally:
        scraper_state["is_running"] = False
        db.close()


def run_single_route_scan(origin: str, destination: str) -> list[dict]:
    """Scan a single route (for manual/test use). Returns flights found."""
    scraper_state["is_running"] = True
    db = SessionLocal()
    result = []

    try:
        exclude_me = get_setting(db, "exclude_middle_east", "false") == "true"
        today = date.today()
        search_dates = [today + timedelta(days=7)]

        result = scan_route(origin, destination, search_dates, exclude_me, db)

        # Update price history
        if result:
            prices = [f["price"] for f in result if f["price"] > 0]
            if prices:
                db.add(PriceHistory(
                    origin=origin,
                    destination=destination,
                    min_price=min(prices),
                    avg_price=sum(prices) / len(prices),
                    max_price=max(prices),
                    sample_count=len(prices),
                    recorded_date=today,
                ))

        db.commit()
        scraper_state["last_scan_at"] = datetime.utcnow()
        scraper_state["last_error"] = None

    except Exception as e:
        logger.error(f"Single route scan failed: {e}")
        scraper_state["last_error"] = str(e)
        db.rollback()
    finally:
        scraper_state["is_running"] = False
        db.close()

    return result


def start_scheduler(interval_minutes: int = 60) -> None:
    """Start the background scheduler."""
    scheduler.add_job(run_scan, "interval", minutes=interval_minutes, id="flight_scan", replace_existing=True)
    scheduler.start()
    logger.info(f"Scheduler started: scanning every {interval_minutes} minutes")


def stop_scheduler() -> None:
    scheduler.shutdown(wait=False)
