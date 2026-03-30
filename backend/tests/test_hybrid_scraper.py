from unittest.mock import patch
from app.scraper.hybrid_scraper import scrape_flights


def test_uses_serpapi_when_available():
    mock_flights = [{"origin": "WAW", "destination": "BKK", "price": 1247}]
    with patch("app.scraper.hybrid_scraper.search_flights_serpapi", return_value=mock_flights) as serpapi_mock:
        result = scrape_flights("WAW", "BKK", "2026-04-15")
        assert result == mock_flights
        serpapi_mock.assert_called_once()


def test_falls_back_to_selenium():
    selenium_flights = [{"origin": "WAW", "destination": "BKK", "price": 1300}]
    with (
        patch("app.scraper.hybrid_scraper.search_flights_serpapi", return_value=[]),
        patch("app.scraper.hybrid_scraper.search_flights_selenium", return_value=selenium_flights) as sel_mock,
    ):
        result = scrape_flights("WAW", "BKK", "2026-04-15")
        assert result == selenium_flights
        sel_mock.assert_called_once()
