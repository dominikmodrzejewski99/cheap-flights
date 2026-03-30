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
