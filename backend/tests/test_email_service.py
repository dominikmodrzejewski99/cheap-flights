from unittest.mock import patch, MagicMock
from app.notifications.templates import build_alert_html


def test_build_alert_html_contains_price():
    html = build_alert_html(
        origin="WAW",
        destination="BKK",
        price=1247,
        airline="Qatar Airways",
        max_price=1500,
    )
    assert "1247" in html or "1,247" in html
    assert "WAW" in html
    assert "BKK" in html
    assert "Qatar Airways" in html


def test_build_alert_html_calculates_savings():
    html = build_alert_html(origin="WAW", destination="BKK", price=1000, airline="LOT", max_price=2000)
    assert "50%" in html


def test_send_alert_email_with_smtp():
    from app.models import Alert
    alert = MagicMock(spec=Alert)
    alert.origin = "WAW"
    alert.destination = "BKK"
    alert.max_price = 1500

    flight = {"origin": "WAW", "destination": "BKK", "price": 1247, "airline": "Qatar Airways"}

    # Mock DB settings
    db = MagicMock()
    from app.models import AppSettings
    settings = {"smtp_host": "smtp.test.com", "smtp_port": "587", "smtp_user": "a@b.com", "smtp_password": "pass", "smtp_to": "c@d.com"}
    def mock_filter_by(key):
        mock_result = MagicMock()
        mock_result.first.return_value = MagicMock(value=settings.get(key, ""))
        return mock_result
    db.query.return_value.filter_by = mock_filter_by

    with patch("app.notifications.email_service.smtplib") as mock_smtp:
        mock_server = MagicMock()
        mock_smtp.SMTP.return_value.__enter__ = MagicMock(return_value=mock_server)
        mock_smtp.SMTP.return_value.__exit__ = MagicMock(return_value=False)

        from app.notifications.email_service import send_alert_email
        result = send_alert_email(alert, flight, db)
        assert result is True
        mock_server.send_message.assert_called_once()
