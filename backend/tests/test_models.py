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
