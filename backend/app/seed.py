from sqlalchemy.orm import Session
from app.models import Airport, AppSettings

AIRPORTS = [
    # Poland
    ("WAW", "Warsaw Chopin", "Poland", "poland"),
    ("KRK", "Kraków Balice", "Poland", "poland"),
    ("GDN", "Gdańsk Lech Wałęsa", "Poland", "poland"),
    ("WRO", "Wrocław Copernicus", "Poland", "poland"),
    ("KTW", "Katowice Pyrzowice", "Poland", "poland"),
    ("POZ", "Poznań Ławica", "Poland", "poland"),
    # Destinations
    ("BKK", "Bangkok Suvarnabhumi", "Thailand", "destination"),
    ("DMK", "Bangkok Don Mueang", "Thailand", "destination"),
    # European hubs
    ("BER", "Berlin Brandenburg", "Germany", "europe"),
    ("BUD", "Budapest Liszt Ferenc", "Hungary", "europe"),
    ("VIE", "Vienna Schwechat", "Austria", "europe"),
    ("PRG", "Prague Václav Havel", "Czech Republic", "europe"),
    # Scandinavia
    ("CPH", "Copenhagen Kastrup", "Denmark", "scandinavia"),
    ("ARN", "Stockholm Arlanda", "Sweden", "scandinavia"),
    ("OSL", "Oslo Gardermoen", "Norway", "scandinavia"),
    ("HEL", "Helsinki Vantaa", "Finland", "scandinavia"),
]

DEFAULT_SETTINGS = {
    "smtp_host": "smtp.gmail.com",
    "smtp_port": "587",
    "smtp_user": "",
    "smtp_password": "",
    "smtp_to": "",
    "scan_interval_minutes": "60",
    "exclude_middle_east": "false",
}


def seed_airports(db: Session) -> None:
    existing = {a.iata_code for a in db.query(Airport).all()}
    for iata, name, country, region in AIRPORTS:
        if iata not in existing:
            # Only Polish airports active by default to conserve API calls
            is_active = region in ("poland", "destination")
            db.add(Airport(iata_code=iata, name=name, country=country, region=region, is_active=is_active))
    db.commit()


def seed_settings(db: Session) -> None:
    existing = {s.key for s in db.query(AppSettings).all()}
    for key, value in DEFAULT_SETTINGS.items():
        if key not in existing:
            db.add(AppSettings(key=key, value=value))
    db.commit()


def seed_all(db: Session) -> None:
    seed_airports(db)
    seed_settings(db)
