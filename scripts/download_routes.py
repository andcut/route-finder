from __future__ import annotations

import json
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
ROUTES_DIR = RAW_DIR / "routes"
CONFIG_PATH = Path(__file__).resolve().parent / "source_config.json"
WINDOW_PATH = RAW_DIR / "window.json"


def download(url: str, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with requests.get(url, stream=True, timeout=120) as response:
        response.raise_for_status()
        with output_path.open("wb") as handle:
            for chunk in response.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    handle.write(chunk)


def main() -> None:
    if not CONFIG_PATH.exists():
        raise SystemExit("Missing scripts/source_config.json")
    if not WINDOW_PATH.exists():
        raise SystemExit("Run pick_latest_window.py first to create data/raw/window.json")

    with CONFIG_PATH.open("r", encoding="utf-8") as handle:
        config = json.load(handle)

    with WINDOW_PATH.open("r", encoding="utf-8") as handle:
        window_data = json.load(handle)

    window = window_data.get("window")
    if not window:
        raise SystemExit("window.json missing window value")

    template = config.get("routes_url_template")
    if not template:
        raise SystemExit("routes_url_template must be set")

    dates = window_data.get("dates")
    if dates:
        ROUTES_DIR.mkdir(parents=True, exist_ok=True)
        for date_str in dates:
            url = template.format(date=date_str, window=window)
            filename = f"flight_sample_{date_str}.csv.gz"
            output_path = ROUTES_DIR / filename
            if output_path.exists():
                print(f"Skipping existing {output_path}")
                continue
            print(f"Downloading {date_str} from {url} -> {output_path}")
            download(url, output_path)
    else:
        url = template.format(window=window)
        output_path = RAW_DIR / "routes.parquet"
        print(f"Downloading routes for {window} from {url} -> {output_path}")
        download(url, output_path)


if __name__ == "__main__":
    main()
