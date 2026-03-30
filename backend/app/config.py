from pydantic_settings import BaseSettings


class AppConfig(BaseSettings):
    database_url: str = "sqlite:///./flights.db"
    serpapi_key: str = ""
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_to: str = ""
    scan_interval_minutes: int = 60

    class Config:
        env_file = ".env"


config = AppConfig()
