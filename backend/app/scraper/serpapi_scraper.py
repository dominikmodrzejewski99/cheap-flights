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

            # Extract departure date from first segment
            dep_date = ""
            if segments:
                dep_info = segments[0].get("departure_airport", {})
                dep_date = dep_info.get("time", "")[:10] if dep_info.get("time") else ""

            booking_token = item.get("booking_token", "")

            # Build Google Flights booking link with token if available
            if booking_token:
                link = f"https://www.google.com/travel/flights/booking?tfs={booking_token}&curr=PLN&hl=pl"
            else:
                link = f"https://www.google.com/travel/flights?q=Flights+from+{origin}+to+{destination}+on+{dep_date}&curr=PLN&hl=pl"

            flights.append({
                "origin": origin,
                "destination": destination,
                "price": item.get("price", 0),
                "currency": "PLN",
                "airline": airline,
                "layovers": ",".join(layover_ids),
                "layover_count": len(layover_ids),
                "duration_minutes": item.get("total_duration", 0),
                "departure_date": dep_date,
                "booking_token": booking_token,
                "link": link,
            })
    return flights


def search_flights_serpapi(origin: str, destination: str, outbound_date: str, return_date: str | None = None) -> list[dict]:
    """Query SerpAPI Google Flights and return parsed results."""
    if not config.serpapi_key:
        logger.warning("SerpAPI key not configured, skipping")
        return []

    # type=2 is one-way, type=1 is round-trip
    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": destination,
        "outbound_date": outbound_date,
        "currency": "PLN",
        "hl": "pl",
        "api_key": config.serpapi_key,
        "type": "2",  # one-way
    }
    if return_date:
        params["type"] = "1"  # round-trip
        params["return_date"] = return_date

    try:
        logger.info(f"SerpAPI call: {origin}->{destination} on {outbound_date}")
        search = GoogleSearch(params)
        data = search.get_dict()

        if "error" in data:
            logger.error(f"SerpAPI returned error: {data['error']}")
            return []

        flights = parse_serpapi_response(data, origin, destination)
        logger.info(f"SerpAPI: {len(flights)} flights for {origin}->{destination} on {outbound_date}")
        return flights
    except Exception as e:
        logger.error(f"SerpAPI error for {origin}->{destination}: {e}")
        return []
