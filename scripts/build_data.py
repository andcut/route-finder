from __future__ import annotations

import csv
import json
from datetime import datetime, timezone
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
PUBLIC_DIR = ROOT / "public" / "data"
CONFIG_PATH = Path(__file__).resolve().parent / "source_config.json"
WINDOW_PATH = RAW_DIR / "window.json"


def parse_float(value: str | None) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except ValueError:
        return None


def load_countries(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    countries: dict[str, str] = {}
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            code = (row.get("code") or "").strip().upper()
            name = (row.get("name") or "").strip()
            if code and name:
                countries[code] = name
    return countries


def load_airports(path: Path, countries: dict[str, str]) -> dict[str, dict]:
    airports: dict[str, dict] = {}
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            icao = (row.get("gps_code") or row.get("ident") or "").strip().upper()
            if not icao:
                continue

            lat = parse_float(row.get("latitude_deg") or row.get("latitude"))
            lon = parse_float(row.get("longitude_deg") or row.get("longitude"))
            if lat is None or lon is None:
                continue

            iata = (row.get("iata_code") or row.get("iata") or "").strip().upper()
            name = (row.get("name") or "").strip()
            city = (row.get("municipality") or row.get("city") or "").strip()
            country_code = (row.get("iso_country") or row.get("country") or "").strip()
            country = countries.get(country_code, country_code or "Unknown")

            airports[icao] = {
                "icao": icao,
                "iata": iata or None,
                "name": name or icao,
                "city": city or name or icao,
                "country": country or "Unknown",
                "lat": lat,
                "lon": lon,
            }

    return airports


def load_config() -> dict:
    if not CONFIG_PATH.exists():
        raise SystemExit("Missing scripts/source_config.json")
    with CONFIG_PATH.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def main() -> None:
    config = load_config()
    airports_path = RAW_DIR / "airports.csv"
    routes_path = RAW_DIR / "routes.parquet"
    routes_glob = config.get("routes_glob")
    routes_format = (config.get("routes_format") or "parquet").lower()

    if not airports_path.exists():
        raise SystemExit("Missing data/raw/airports.csv. Run download_airports.py.")
    if routes_format == "csv":
        if not routes_glob:
            raise SystemExit("routes_glob must be set for CSV routes format.")
        if not list((ROOT / routes_glob).parent.glob("*.csv.gz")) and not list(
            (ROOT / routes_glob).parent.glob("*.csv")
        ):
            raise SystemExit("No route CSV files found. Run download_routes.py.")
    else:
        if not routes_path.exists():
            raise SystemExit("Missing data/raw/routes.parquet. Run download_routes.py.")

    if not WINDOW_PATH.exists():
        raise SystemExit("Missing data/raw/window.json. Run pick_latest_window.py.")

    with WINDOW_PATH.open("r", encoding="utf-8") as handle:
        window_data = json.load(handle)

    window = window_data.get("window", "unknown")

    countries = load_countries(RAW_DIR / "countries.csv")
    airports = load_airports(airports_path, countries)
    if not airports:
        raise SystemExit("No airports loaded. Check airports.csv format.")

    origin_field = config.get("routes_origin_field", "adep")
    dest_field = config.get("routes_destination_field", "ades")

    if routes_format == "csv":
        glob_path = (ROOT / routes_glob).as_posix()
        query = f"""
            SELECT
                upper(trim({origin_field})) AS src,
                upper(trim({dest_field})) AS dest,
                COUNT(*)::BIGINT AS n
            FROM read_csv_auto(
              '{glob_path}',
              header=true,
              ignore_errors=true
            )
            WHERE {origin_field} IS NOT NULL
              AND {dest_field} IS NOT NULL
              AND trim({origin_field}) <> ''
              AND trim({dest_field}) <> ''
            GROUP BY src, dest
        """
    else:
        query = f"""
            SELECT
                upper({origin_field}) AS src,
                upper({dest_field}) AS dest,
                COUNT(*)::BIGINT AS n
            FROM read_parquet('{routes_path.as_posix()}')
            WHERE {origin_field} IS NOT NULL
              AND {dest_field} IS NOT NULL
              AND {origin_field} <> ''
              AND {dest_field} <> ''
            GROUP BY src, dest
        """

    con = duckdb.connect()
    rows = con.execute(query).fetchall()

    routes_by_dest: dict[str, list[dict]] = {}
    for src, dest, count in rows:
        if src not in airports or dest not in airports:
            continue
        routes_by_dest.setdefault(dest, []).append({"src": src, "n": int(count)})

    if not routes_by_dest:
        raise SystemExit("No routes matched airport list. Check field names or data.")

    max_per_dest = int(config.get("max_origins_per_destination", 0) or 0)
    ordered_routes: dict[str, list[dict]] = {}
    for dest in sorted(routes_by_dest.keys()):
        origins = sorted(routes_by_dest[dest], key=lambda item: item["n"], reverse=True)
        if max_per_dest and len(origins) > max_per_dest:
            origins = origins[:max_per_dest]
        ordered_routes[dest] = origins

    active_codes = set()
    for dest, origins in ordered_routes.items():
        active_codes.add(dest)
        for origin in origins:
            active_codes.add(origin["src"])

    airports_output = [airports[code] for code in sorted(active_codes) if code in airports]

    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    with (PUBLIC_DIR / "airports.min.json").open("w", encoding="utf-8") as handle:
        json.dump(airports_output, handle, separators=(",", ":"))

    with (PUBLIC_DIR / "routes_by_dest.min.json").open("w", encoding="utf-8") as handle:
        json.dump(ordered_routes, handle, separators=(",", ":"))

    meta = {
        "window": window,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "airports_count": len(airports_output),
        "routes_count": sum(len(origins) for origins in ordered_routes.values()),
        "source": config.get("routes_source", "Observed flight list"),
    }
    if "days_present" in window_data:
        meta["days_present"] = window_data.get("days_present")
        meta["days_expected"] = window_data.get("days_expected")

    with (PUBLIC_DIR / "meta.json").open("w", encoding="utf-8") as handle:
        json.dump(meta, handle, indent=2)

    print("Wrote data to public/data")


if __name__ == "__main__":
    main()
