from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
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
    return TestClient(app)


def test_create_and_list_alerts():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "destination": "BKK", "max_price": 1500})
    assert resp.status_code == 200
    alert = resp.json()
    assert alert["max_price"] == 1500

    resp = client.get("/alerts")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_delete_alert():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "max_price": 1500})
    alert_id = resp.json()["id"]

    resp = client.delete(f"/alerts/{alert_id}")
    assert resp.status_code == 200

    resp = client.get("/alerts")
    assert len(resp.json()) == 0


def test_toggle_alert():
    client = get_test_client()
    resp = client.post("/alerts", json={"origin": "WAW", "max_price": 1500})
    alert_id = resp.json()["id"]

    resp = client.patch(f"/alerts/{alert_id}/toggle")
    assert resp.status_code == 200
    assert resp.json()["is_active"] is False
