import logging
from serpapi import GoogleSearch
from app.config import config

logger = logging.getLogger(__name__)


def parse_serpapi_response(data: dict, origin: str, destination: str) -> list[dict]:
    """Parse SerpAPI Google Flights response into flat flight dicts."""
    flights = []
    for group_key in ("best_flights", "other_flights"):
        for item in data.get(group_key, []):
            layover_ids = [lay.get("id", "") for lay in item.get("layovers", [])]
            segments = item.get("flights", [])
            airline = segments[0]["airline"] if segments else "Unknown"

            flights.append({
                "origin": origin,
                "destination": destination,
                "price": item.get("price", 0),
                "currency": "PLN",
                "airline": airline,
                "layovers": ",".join(layover_ids),
                "layover_count": len(layover_ids),
                "duration_minutes": item.get("total_duration", 0),
                "link": "",
            })
    return flights


def search_flights_serpapi(origin: str, destination: str, outbound_date: str, return_date: str | None = None) -> list[dict]:
    """Query SerpAPI Google Flights and return parsed results."""
    if not config.serpapi_key:
        logger.warning("SerpAPI key not configured, skipping")
        return []

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": destination,
        "outbound_date": outbound_date,
        "currency": "PLN",
        "hl": "pl",
        "api_key": config.serpapi_key,
        "type": "1" if return_date is None else "3",
    }
    if return_date:
        params["return_date"] = return_date

    try:
        search = GoogleSearch(params)
        data = search.get_dict()
        return parse_serpapi_response(data, origin, destination)
    except Exception as e:
        logger.error(f"SerpAPI error for {origin}->{destination}: {e}")
        return []
