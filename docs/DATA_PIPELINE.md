# Data Pipeline

## Summary
The pipeline collects airport metadata and observed flight samples, aggregates
routes by destination, and writes static JSON files to `public/data`.

## Inputs
- OurAirports
  - `airports.csv` (airport metadata)
  - `countries.csv` (country code to name mapping)
- OpenSky data samples
  - `flight_sample_YYYY-MM-DD.csv.gz`

## Outputs
- `public/data/airports.min.json`
- `public/data/routes_by_dest.min.json`
- `public/data/meta.json`

## Configuration
Edit `scripts/source_config.json`:

- `airports_url`: OurAirports airports CSV URL
- `countries_url`: OurAirports countries CSV URL
- `routes_provider`: `opensky_samples` (current implementation)
- `routes_list_url`: S3 listing URL for samples
- `routes_prefix`: prefix used to filter sample objects
- `routes_url_template`: download URL template (uses `{date}`)
- `routes_date_format`: date format used in file names
- `routes_format`: `csv`
- `routes_glob`: local glob for downloaded routes
- `routes_origin_field`: `estdepartureairport`
- `routes_destination_field`: `estarrivalairport`
- `max_origins_per_destination`: cap for list size
- `routes_source`: label shown in UI and metadata

## Window selection
`scripts/pick_latest_window.py`:
- Lists available sample dates from the S3 bucket
- Picks the latest full month available
- Writes `data/raw/window.json` with:
  - `window`: YYYY-MM
  - `dates`: list of daily files
  - `days_present`, `days_expected`

## Downloads
`scripts/download_airports.py`:
- Downloads `airports.csv`
- Downloads `countries.csv` when configured

`scripts/download_routes.py`:
- Downloads daily CSV.gz files for the selected window
- Stores them under `data/raw/routes`

## Build step
`scripts/build_data.py`:
- Loads `airports.csv` and enriches with `countries.csv`
- Reads all CSV.gz files via DuckDB
- Aggregates routes by destination with counts
- Drops routes missing airport metadata
- Writes minified JSON to `public/data`

## Expected schema
`airports.min.json` item:

```json
{
  "icao": "KJFK",
  "iata": "JFK",
  "name": "John F. Kennedy International Airport",
  "city": "New York",
  "country": "United States",
  "lat": 40.6413,
  "lon": -73.7781
}
```

`routes_by_dest.min.json`:

```json
{
  "EGLL": [
    { "src": "KJFK", "n": 150 },
    { "src": "KLAX", "n": 92 }
  ]
}
```

`meta.json`:

```json
{
  "window": "2022-09",
  "generated_at": "2026-01-03T19:24:43+00:00",
  "airports_count": 12514,
  "routes_count": 258942,
  "source": "OpenSky Network data samples (flightlist)",
  "days_present": 30,
  "days_expected": 30
}
```

## Notes
- The pipeline ignores routes with missing airport metadata.
- Output size can be capped with `max_origins_per_destination`.
- If you swap datasets, update `routes_origin_field` and
  `routes_destination_field` to match the CSV schema.

