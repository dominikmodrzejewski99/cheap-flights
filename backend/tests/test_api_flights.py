from datetime import datetime, date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.models import Flight, PriceHistory


def get_test_app():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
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
