from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.flights import router as flights_router
from app.api.alerts import router as alerts_router
from app.api.routes import router as routes_router
from app.api.settings import router as settings_router
from app.api.scraper_status import router as scraper_status_router


def create_app() -> FastAPI:
    app = FastAPI(title="Cheap Flights API", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(flights_router)
    app.include_router(alerts_router)
    app.include_router(routes_router)
    app.include_router(settings_router)
    app.include_router(scraper_status_router)

    return app
