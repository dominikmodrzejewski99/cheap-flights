from app.scraper.serpapi_scraper import parse_serpapi_response


MOCK_RESPONSE = {
    "best_flights": [
        {
            "flights": [
                {
                    "departure_airport": {"id": "WAW"},
                    "arrival_airport": {"id": "DOH"},
                    "airline": "Qatar Airways",
                    "duration": 320,
                },
                {
                    "departure_airport": {"id": "DOH"},
                    "arrival_airport": {"id": "BKK"},
                    "airline": "Qatar Airways",
                    "duration": 420,
                },
            ],
            "price": 1247,
            "total_duration": 840,
            "layovers": [{"id": "DOH", "duration": 100}],
        }
    ],
    "other_flights": [
        {
            "flights": [
                {
                    "departure_airport": {"id": "WAW"},
                    "arrival_airport": {"id": "BKK"},
                    "airline": "Scoot",
                    "duration": 660,
                }
            ],
            "price": 1560,
            "total_duration": 660,
            "layovers": [],
        }
    ],
}


def test_parse_serpapi_response():
    flights = parse_serpapi_response(MOCK_RESPONSE, origin="WAW", destination="BKK")
    assert len(flights) == 2
    assert flights[0]["price"] == 1247
    assert flights[0]["airline"] == "Qatar Airways"
    assert flights[0]["layovers"] == "DOH"
    assert flights[0]["layover_count"] == 1
    assert flights[0]["link"] != ""
    assert flights[1]["price"] == 1560
    assert flights[1]["layovers"] == ""
    assert flights[1]["layover_count"] == 0


def test_parse_empty_response():
    flights = parse_serpapi_response({}, origin="WAW", destination="BKK")
    assert flights == []
