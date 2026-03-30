import threading
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Airport
from app.schemas import ScraperStatusOut
from app.scraper.scheduler import scraper_state, scheduler, run_scan, run_single_route_scan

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
        api_calls_used=scraper_state.get("api_calls_used", 0),
    )


@router.post("/scraper/scan")
def trigger_full_scan():
    """Manually trigger a full scan of all active routes."""
    if scraper_state["is_running"]:
        raise HTTPException(status_code=409, detail="Scan already in progress")
    threading.Thread(target=run_scan, daemon=True).start()
    return {"ok": True, "message": "Full scan started"}


@router.post("/scraper/scan-route")
def trigger_route_scan(
    origin: str = Query(..., description="e.g. WAW"),
    destination: str = Query("BKK"),
):
    """Scan a single route (1 API call). Good for testing."""
    if scraper_state["is_running"]:
        raise HTTPException(status_code=409, detail="Scan already in progress")
    flights = run_single_route_scan(origin.upper(), destination.upper())
    return {
        "ok": True,
        "flights_found": len(flights),
        "flights": flights[:10],
        "api_calls_total": scraper_state["api_calls_used"],
    }
