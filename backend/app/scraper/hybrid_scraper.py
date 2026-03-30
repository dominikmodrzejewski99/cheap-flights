import logging
from app.scraper.serpapi_scraper import search_flights_serpapi
from app.scraper.selenium_scraper import search_flights_selenium

logger = logging.getLogger(__name__)


def scrape_flights(origin: str, destination: str, outbound_date: str) -> list[dict]:
    """Try SerpAPI first, fall back to Selenium if no results."""
    logger.info(f"Scraping {origin} -> {destination} on {outbound_date}")

    flights = search_flights_serpapi(origin, destination, outbound_date)
    if flights:
        logger.info(f"SerpAPI returned {len(flights)} flights for {origin}->{destination}")
        return flights

    logger.info(f"SerpAPI returned no results, trying Selenium for {origin}->{destination}")
    flights = search_flights_selenium(origin, destination, outbound_date)
    logger.info(f"Selenium returned {len(flights)} flights for {origin}->{destination}")
    return flights
