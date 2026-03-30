from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AppSettings
from app.schemas import SettingsOut, SettingsUpdate

router = APIRouter(prefix="/settings", tags=["settings"])

SETTING_KEYS = ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_to", "scan_interval_minutes", "exclude_middle_east"]


def _get(db: Session, key: str) -> str:
    s = db.query(AppSettings).filter_by(key=key).first()
    return s.value if s else ""


@router.get("", response_model=SettingsOut)
def get_settings(db: Session = Depends(get_db)):
    return SettingsOut(
        smtp_host=_get(db, "smtp_host"),
        smtp_port=int(_get(db, "smtp_port") or "587"),
        smtp_user=_get(db, "smtp_user"),
        smtp_to=_get(db, "smtp_to"),
        scan_interval_minutes=int(_get(db, "scan_interval_minutes") or "60"),
        exclude_middle_east=_get(db, "exclude_middle_east") == "true",
    )


@router.put("", response_model=SettingsOut)
def update_settings(data: SettingsUpdate, db: Session = Depends(get_db)):
    updates = data.model_dump(exclude_none=True)
    for key, value in updates.items():
        setting = db.query(AppSettings).filter_by(key=key).first()
        str_value = str(value).lower() if isinstance(value, bool) else str(value)
        if setting:
            setting.value = str_value
        else:
            db.add(AppSettings(key=key, value=str_value))
    db.commit()
    return get_settings(db)
