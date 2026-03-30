from app.scraper.filters import filter_middle_east_layovers


def test_filters_out_doha_layover():
    flights = [
        {"airline": "Qatar", "layovers": "DOH", "price": 1200},
        {"airline": "LOT", "layovers": "FRA", "price": 1500},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "LOT"


def test_filters_out_multiple_me_layovers():
    flights = [
        {"airline": "Emirates", "layovers": "DXB", "price": 1100},
        {"airline": "Etihad", "layovers": "AUH", "price": 1150},
        {"airline": "Finnair", "layovers": "HEL", "price": 1600},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "Finnair"


def test_keeps_all_when_no_me():
    flights = [
        {"airline": "LOT", "layovers": "FRA", "price": 1500},
        {"airline": "Finnair", "layovers": "HEL", "price": 1600},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 2


def test_handles_empty_layovers():
    flights = [
        {"airline": "Scoot", "layovers": "", "price": 1560},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1


def test_handles_multi_stop_with_me():
    flights = [
        {"airline": "Turkish", "layovers": "IST,DOH", "price": 1300},
        {"airline": "LOT", "layovers": "FRA,ZRH", "price": 1700},
    ]
    result = filter_middle_east_layovers(flights)
    assert len(result) == 1
    assert result[0]["airline"] == "LOT"
