import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from sqlalchemy.orm import Session

from app.models import Alert, AppSettings
from app.notifications.templates import build_alert_html

logger = logging.getLogger(__name__)


def _get_setting(db: Session, key: str) -> str:
    setting = db.query(AppSettings).filter_by(key=key).first()
    return setting.value if setting else ""


def send_alert_email(alert: Alert, flight: dict, db: Session) -> bool:
    """Send a price alert email for a cheap flight."""
    smtp_host = _get_setting(db, "smtp_host")
    smtp_port = int(_get_setting(db, "smtp_port") or "587")
    smtp_user = _get_setting(db, "smtp_user")
    smtp_password = _get_setting(db, "smtp_password")
    smtp_to = _get_setting(db, "smtp_to")

    if not all([smtp_host, smtp_user, smtp_password, smtp_to]):
        logger.warning("SMTP not configured, skipping email")
        return False

    html = build_alert_html(
        origin=flight["origin"],
        destination=flight["destination"],
        price=flight["price"],
        airline=flight.get("airline", "Unknown"),
        max_price=alert.max_price,
    )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"Tani lot! {flight['origin']}->{flight['destination']} za {flight['price']:.0f} PLN"
    msg["From"] = smtp_user
    msg["To"] = smtp_to
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        logger.info(f"Alert email sent: {flight['origin']}->{flight['destination']} at {flight['price']} PLN")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False
