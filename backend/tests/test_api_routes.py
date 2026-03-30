from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.models import Airport
from app.api.router import create_app


def get_test_client():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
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
