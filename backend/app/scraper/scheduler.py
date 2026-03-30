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
