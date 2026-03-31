import logging
from serpapi import GoogleSearch
from app.config import config

logger = logging.getLogger(__name__)

# Airline name -> booking search URL builder
# Each returns a URL with origin, destination, date pre-filled
AIRLINE_BOOKING_URLS = {
    # Verified with Selenium headless browser 2026-03-31
    "LOT": lambda o, d, dt: f"https://www.lot.com/pl/pl/#/booking/search/{o}/{d}/{dt}/1/0/0/Economy",
    "Lufthansa": lambda o, d, dt: f"https://www.lufthansa.com/pl/pl/flight-search?searchType=ONEWAY&cbm=eco&paxCombination=1,0,0,0&from={o}&to={d}&outDate={dt}",
    "Air France": lambda o, d, dt: f"https://wwws.airfrance.pl/search/open-dates?pax=1:0:0:0:0:0:0:0&cabinClass=ECONOMY&activeConnection=0&connections={o}>{d}:{dt}",
    "Emirates": lambda o, d, dt: f"https://www.emirates.com/pl/polish/book/?from={o}&to={d}&departing={dt}&pax=1&class=Economy",
    "Finnair": lambda o, d, dt: f"https://www.finnair.com/pl-pl/search?adults=1&children=0&infants=0&tripType=ONE_WAY&origin={o}&destination={d}&departureDate={dt}&cabin=economy",
    "Qatar Airways": lambda o, d, dt: f"https://booking.qatarairways.com/nsp/views/showBooking.action?from={o}&to={d}&departing={dt}&adults=1&children=0&infants=0&trip=O&class=E",
    "Turkish Airlines": lambda o, d, dt: f"https://www.turkishairlines.com/en-int/flights/booking/",
    "KLM": lambda o, d, dt: f"https://www.klm.pl/search/open-dates?pax=1:0:0:0:0:0:0:0&cabinClass=ECONOMY&activeConnection=0&connections={o}>{d}:{dt}",
    "Swiss": lambda o, d, dt: f"https://www.swiss.com/ch/en/book",
    "Austrian": lambda o, d, dt: f"https://www.austrian.com/pl/en/book?origin={o}&destination={d}&outDate={dt}&adults=1&tripType=oneWay&cabin=economy",
    "SAS": lambda o, d, dt: f"https://www.flysas.com/pl-pl/book/flights/?from={o}&to={d}&outDate={dt}&adt=1",
    "Wizz Air": lambda o, d, dt: f"https://wizzair.com/pl-pl/booking/select-flight/{o}/{d}/{dt}",
    "Ryanair": lambda o, d, dt: f"https://www.ryanair.com/pl/pl/trip/flights/select?adults=1&origin={o}&destination={d}&dateOut={dt}",
    "Oman Air": lambda o, d, dt: f"https://www.omanair.com/book?origin={o}&destination={d}&departureDate={dt}&adults=1",
    "Thai Airways": lambda o, d, dt: f"https://www.thaiairways.com/en_GB/booking/flight_search.page?from={o}&to={d}&departDate={dt}&adult=1",
}


def _build_airline_link(airline: str, origin: str, destination: str, dep_date: str, booking_token: str = "") -> str:
    """Build a direct airline booking URL, with Google Flights fallback."""
    airline_lower = airline.lower().strip()

    # Try exact match (case-insensitive)
    for key, builder in AIRLINE_BOOKING_URLS.items():
        if key.lower() == airline_lower:
            return builder(origin, destination, dep_date)

    # Try partial match (e.g. "LOT Polish Airlines" matches "LOT")
    for key, builder in AIRLINE_BOOKING_URLS.items():
        if key.lower() in airline_lower or airline_lower in key.lower():
            return builder(origin, destination, dep_date)

    # Fallback: Google Flights with booking token for exact itinerary
    if booking_token:
        return f"https://www.google.com/travel/flights/booking?token={booking_token}&curr=PLN&hl=pl"
    return f"https://www.google.com/travel/flights?q=Flights+{airline}+from+{origin}+to+{destination}+on+{dep_date}&curr=PLN&hl=pl"


def parse_serpapi_response(data: dict, origin: str, destination: str, outbound_date: str = "") -> list[dict]:
    """Parse SerpAPI Google Flights response into flat flight dicts."""
    flights = []
    for group_key in ("best_flights", "other_flights"):
        for item in data.get(group_key, []):
            layover_ids = [lay.get("id", "") for lay in item.get("layovers", [])]
            segments = item.get("flights", [])
            airline = segments[0]["airline"] if segments else "Unknown"

            # Extract departure date from first segment, fall back to search date
            dep_date = ""
            if segments:
                dep_info = segments[0].get("departure_airport", {})
                dep_date = dep_info.get("time", "")[:10] if dep_info.get("time") else ""
            if not dep_date:
                dep_date = outbound_date

            booking_token = item.get("booking_token", "")
            link = _build_airline_link(airline, origin, destination, dep_date, booking_token)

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

        flights = parse_serpapi_response(data, origin, destination, outbound_date)
        logger.info(f"SerpAPI: {len(flights)} flights for {origin}->{destination} on {outbound_date}")
        return flights
    except Exception as e:
        logger.error(f"SerpAPI error for {origin}->{destination}: {e}")
        return []
