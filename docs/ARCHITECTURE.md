# Architecture

## Overview
Observed Route Explorer is a static, mobile-first web app for visualizing observed
nonstop routes into a selected destination airport. There is no backend. Data is
preprocessed into static JSON and served from `public/data`.

Key goals:
- Zero runtime backend dependencies
- Predictable performance on mobile
- Clear provenance for data freshness
- Simple, repeatable data refresh pipeline

## Core flow
1. Static JSON files are built by the Python + DuckDB pipeline.
2. The Astro + React client downloads JSON files from `public/data`.
3. The user selects a destination, and the UI renders:
   - A map with origin markers and route polylines
   - A sortable/filterable list of origins and counts

## Technology stack
- Astro: static site generator
- React: UI state + component rendering
- Leaflet + React Leaflet: map rendering
- Fuse.js: fuzzy search for destination selection
- Python + DuckDB: data extraction and aggregation

## Data assets
The client expects three JSON files under `public/data`:
- `airports.min.json`: airport metadata and coordinates
- `routes_by_dest.min.json`: destination -> origins list with counts
- `meta.json`: data window metadata and counts

All rendering depends on these files. The app includes sample data for local dev.

## Client component map
- `src/components/App.tsx`
  - Top-level orchestration
  - Data fetching
  - Destination selection + deep-linking + recent destinations
  - Origin filtering and sorting
- `src/components/DestinationSearch.tsx`
  - Fuzzy search + result ranking
  - Destination selection
- `src/components/RouteMap.tsx`
  - Leaflet map + markers + polylines
  - Auto-fit bounds to visible routes
- `src/components/RouteList.tsx`
  - List rendering
  - Filter + sort controls
- `src/components/DataBadge.tsx`
  - Data freshness + coverage display

## Performance considerations
- `routes_by_dest.min.json` is loaded once and held in memory.
- Route rendering is capped to `DEFAULT_ROUTE_LIMIT` (currently 200).
- Origin list filtering uses a deferred value to avoid UI stalls.
- Destination default ordering uses destination counts to prioritize larger hubs.

## Deployment model
- `npm run build` generates `dist/`.
- Netlify or any static host can serve `dist/`.
- JSON files are served from `public/data` directly.

