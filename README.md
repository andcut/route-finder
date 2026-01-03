# Observed Route Explorer

A mobile-first, map-based web app for exploring observed direct flight routes to any
selected destination airport. The UI is built with Astro + React + Leaflet, while the
data pipeline is a simple Python + DuckDB build that outputs static JSON for Netlify.

## Quick start

```sh
npm install
npm run dev
```

The app ships with sample data in `public/data/` so the UI works out of the box.

## Data pipeline

The pipeline expects two inputs:
- `airports.csv` and `countries.csv` from OurAirports (public domain).
- Observed flight samples from the OpenSky Network data samples bucket (CSV.gz).

Install Python dependencies in a local virtualenv:

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r scripts/requirements.txt
```

Scripts:

```sh
python3 scripts/pick_latest_window.py
python3 scripts/download_airports.py
python3 scripts/download_routes.py
python3 scripts/build_data.py
```

Run the scripts inside the virtualenv created above:

```sh
source .venv/bin/activate
```

Configuration lives in `scripts/source_config.json`:
- `routes_provider` controls which downloader is used (`opensky_samples` by default).
- `routes_url_template` must include `{date}` for the OpenSky samples.
- `routes_origin_field` and `routes_destination_field` should match the CSV schema.

Outputs land in `public/data/`:
- `airports.min.json`
- `routes_by_dest.min.json`
- `meta.json`

## Automation

A GitHub Actions workflow (`.github/workflows/refresh-data.yml`) runs monthly to refresh
JSON outputs and trigger a Netlify deploy via git push.

## Deployment

Build for Netlify with:

```sh
npm run build
```

Publish the `dist/` directory, and ensure `public/data/` is committed so the JSON is
served as static assets.

## Data attribution

- Airport metadata: OurAirports (public domain)
- Observed flights: OpenSky Network data samples (subject to OpenSky data license)
- Map tiles: OpenStreetMap contributors

This app is informational only and is not a schedule or operational data source.

Note: The OpenSky data samples are provided under a license that may restrict public
redistribution. Review the OpenSky data license before deploying a public site.

## Documentation

- `docs/ARCHITECTURE.md`
- `docs/DEVELOPMENT.md`
- `docs/DATA_PIPELINE.md`
- `docs/DEPLOYMENT.md`
- `docs/OPERATIONS.md`
- `docs/DATA_SOURCES_AND_LICENSES.md`
