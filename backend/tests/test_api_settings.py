from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.models import AppSettings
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

    # Seed default settings
    db = TestSession()
    for key, val in [("smtp_host", "smtp.gmail.com"), ("smtp_port", "587"), ("smtp_user", ""), ("smtp_to", ""), ("scan_interval_minutes", "60"), ("exclude_middle_east", "false")]:
        db.add(AppSettings(key=key, value=val))
    db.commit()
    db.close()

    return TestClient(app)


def test_get_settings():
    client = get_test_client()
    resp = client.get("/settings")
    assert resp.status_code == 200
    data = resp.json()
    assert data["smtp_host"] == "smtp.gmail.com"
    assert data["scan_interval_minutes"] == 60
    assert data["exclude_middle_east"] is False


def test_update_settings():
    client = get_test_client()
    resp = client.put("/settings", json={"smtp_host": "smtp.test.com", "exclude_middle_east": True})
    assert resp.status_code == 200
    data = resp.json()
    assert data["smtp_host"] == "smtp.test.com"
    assert data["exclude_middle_east"] is True
