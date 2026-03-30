import logging
import time
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

logger = logging.getLogger(__name__)


def search_flights_selenium(origin: str, destination: str, outbound_date: str) -> list[dict]:
    """Fallback: scrape Google Flights using Selenium + undetected-chromedriver."""
    try:
        import undetected_chromedriver as uc
    except ImportError:
        logger.error("undetected-chromedriver not installed")
        return []

    flights = []
    driver = None
    try:
        options = uc.ChromeOptions()
        options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        driver = uc.Chrome(options=options)

        url = (
            f"https://www.google.com/travel/flights?q="
            f"Flights+from+{origin}+to+{destination}+on+{outbound_date}"
            f"&curr=PLN&hl=pl"
        )
        driver.get(url)
        time.sleep(5)

        # Wait for flight results to load
        WebDriverWait(driver, 15).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "[data-price]"))
        )

        result_elements = driver.find_elements(By.CSS_SELECTOR, "li[data-price]")
        for elem in result_elements[:20]:
            try:
                price_text = elem.get_attribute("data-price") or "0"
                price = int(price_text)

                airline_el = elem.find_elements(By.CSS_SELECTOR, "[data-airline]")
                airline = airline_el[0].text if airline_el else "Unknown"

                stops_el = elem.find_elements(By.CSS_SELECTOR, "[data-stops]")
                stops = int(stops_el[0].get_attribute("data-stops")) if stops_el else 0

                flights.append({
                    "origin": origin,
                    "destination": destination,
                    "price": price,
                    "currency": "PLN",
                    "airline": airline,
                    "layovers": "",
                    "layover_count": stops,
                    "duration_minutes": 0,
                    "link": "",
                })
            except Exception as e:
                logger.debug(f"Failed to parse flight element: {e}")
                continue

    except Exception as e:
        logger.error(f"Selenium scrape failed for {origin}->{destination}: {e}")
    finally:
        if driver:
            driver.quit()

    return flights
