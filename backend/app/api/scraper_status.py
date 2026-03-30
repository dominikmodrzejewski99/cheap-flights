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
