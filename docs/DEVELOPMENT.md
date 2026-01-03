# Development Guide

## Local setup
1) Install Node dependencies:

```sh
npm install
```

2) Start the dev server:

```sh
npm run dev
```

The app is served at `http://localhost:4321`.

## Data pipeline setup
The data pipeline uses a Python virtual environment to avoid system package issues.

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r scripts/requirements.txt
```

Run a full data refresh:

```sh
source .venv/bin/activate
python scripts/pick_latest_window.py
python scripts/download_airports.py
python scripts/download_routes.py
python scripts/build_data.py
```

## JSON outputs
The app reads from `public/data`.

- `public/data/airports.min.json`
- `public/data/routes_by_dest.min.json`
- `public/data/meta.json`

## Development tips
- Use `?dest=ICAO` in the URL to deep-link a destination.
- The app stores the last destination and a small list of recent destinations.
- If `public/data` is missing or corrupt, the app will show a loading error.

## Troubleshooting
- If `pip install` fails: make sure you activated the venv.
- If no routes are produced: verify `routes_origin_field` and
  `routes_destination_field` in `scripts/source_config.json`.
- If the map is blank: check the browser console for missing JSON files.

