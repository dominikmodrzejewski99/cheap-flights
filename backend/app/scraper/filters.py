MIDDLE_EAST_AIRPORTS = {"DOH", "DXB", "AUH", "BAH", "MCT", "RUH", "AMM", "KWI"}


def filter_middle_east_layovers(flights: list[dict]) -> list[dict]:
    """Remove flights that have any layover at a Middle East airport."""
    result = []
    for flight in flights:
        layover_str = flight.get("layovers", "")
        if not layover_str:
            result.append(flight)
            continue
        layover_codes = {code.strip().upper() for code in layover_str.split(",")}
        if not layover_codes & MIDDLE_EAST_AIRPORTS:
            result.append(flight)
    return result
