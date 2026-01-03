from __future__ import annotations

import json
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
CONFIG_PATH = Path(__file__).resolve().parent / "source_config.json"


def download(url: str, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with requests.get(url, stream=True, timeout=60) as response:
        response.raise_for_status()
        with output_path.open("wb") as handle:
            for chunk in response.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    handle.write(chunk)


def main() -> None:
    if not CONFIG_PATH.exists():
        raise SystemExit("Missing scripts/source_config.json")

    with CONFIG_PATH.open("r", encoding="utf-8") as handle:
        config = json.load(handle)

    url = config.get("airports_url")
    if not url:
        raise SystemExit("source_config.json must include airports_url")

    output_path = RAW_DIR / "airports.csv"
    print(f"Downloading airports from {url} -> {output_path}")
    download(url, output_path)

    countries_url = config.get("countries_url")
    if countries_url:
        countries_path = RAW_DIR / "countries.csv"
        print(f"Downloading countries from {countries_url} -> {countries_path}")
        download(countries_url, countries_path)


if __name__ == "__main__":
    main()
