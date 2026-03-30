import logging
from contextlib import asynccontextmanager

from app.api.router import create_app
from app.database import engine, SessionLocal, Base
from app.seed import seed_all
from app.scraper.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app):
    # Startup
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_all(db)
    db.close()
    logger.info("Database initialized and seeded")
    # Scheduler NOT auto-started to conserve API calls (250 limit)
    # Use POST /scraper/scan-route?origin=WAW to test single route (1 call)
    # Use POST /scraper/scan to trigger full scan manually
    # Uncomment below to enable automatic scanning:
    # start_scheduler()

    yield

    # Shutdown
    stop_scheduler()


app = create_app()
app.router.lifespan_context = lifespan

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
