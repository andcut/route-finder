from __future__ import annotations

import calendar
import json
import re
from pathlib import Path
from typing import Iterable

import requests
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
CONFIG_PATH = Path(__file__).resolve().parent / "source_config.json"

DATE_PATTERN = re.compile(r"flight_sample_(\d{4}-\d{2}-\d{2})\.csv\.gz$")


def list_opensky_sample_dates(list_url: str, prefix: str) -> list[str]:
    dates: list[str] = []
    continuation: str | None = None
    while True:
        params = {"list-type": "2", "prefix": prefix}
        if continuation:
            params["continuation-token"] = continuation
        response = requests.get(list_url, params=params, timeout=60)
        response.raise_for_status()
        root = ET.fromstring(response.text)
        for contents in root.findall(".//{http://s3.amazonaws.com/doc/2006-03-01/}Contents"):
            key = contents.findtext("{http://s3.amazonaws.com/doc/2006-03-01/}Key", "")
            match = DATE_PATTERN.search(key or "")
            if match:
                dates.append(match.group(1))
        continuation = root.findtext(
            "{http://s3.amazonaws.com/doc/2006-03-01/}NextContinuationToken"
        )
        if not continuation:
            break
    return sorted(set(dates))


def pick_latest_full_month(dates: Iterable[str]) -> tuple[str, list[str], int, int]:
    by_month: dict[str, list[str]] = {}
    for date_str in dates:
        month_key = date_str[:7]
        by_month.setdefault(month_key, []).append(date_str)

    candidates: list[tuple[str, list[str], int, int]] = []
    for month_key, month_dates in by_month.items():
        year, month = (int(part) for part in month_key.split("-"))
        _, days_in_month = calendar.monthrange(year, month)
        unique_dates = sorted(set(month_dates))
        candidates.append((month_key, unique_dates, len(unique_dates), days_in_month))

    if not candidates:
        raise SystemExit("No route sample dates found.")

    full_months = [item for item in candidates if item[2] >= item[3]]
    if full_months:
        month_key, month_dates, present, expected = sorted(full_months)[-1]
        return month_key, month_dates, present, expected

    month_key, month_dates, present, expected = sorted(candidates)[-1]
    return month_key, month_dates, present, expected


def main() -> None:
    if not CONFIG_PATH.exists():
        raise SystemExit("Missing scripts/source_config.json")

    with CONFIG_PATH.open("r", encoding="utf-8") as handle:
        config = json.load(handle)

    provider = config.get("routes_provider", "")
    latest = None
    dates: list[str] = []
    present = 0
    expected = 0

    if provider == "opensky_samples":
        list_url = config.get("routes_list_url")
        prefix = config.get("routes_prefix")
        if not list_url or not prefix:
            raise SystemExit("Missing routes_list_url or routes_prefix for opensky_samples")
        dates = list_opensky_sample_dates(list_url, prefix)
        latest, dates, present, expected = pick_latest_full_month(dates)
    else:
        available = config.get("available_months")
        if not available:
            raise SystemExit("source_config.json must include available_months")
        latest = max(available)

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    output_path = RAW_DIR / "window.json"
    with output_path.open("w", encoding="utf-8") as handle:
        payload = {"window": latest}
        if dates:
            payload["dates"] = dates
            payload["days_present"] = present
            payload["days_expected"] = expected
        json.dump(payload, handle, indent=2)

    print(f"Selected window: {latest}")


if __name__ == "__main__":
    main()
