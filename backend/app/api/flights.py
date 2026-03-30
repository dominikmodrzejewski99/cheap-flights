from datetime import date, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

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
