# Deployment

## Static hosting
The app is a static site built with Astro. Any static host works.

Build output:
- `npm run build`
- Output directory: `dist/`

## Netlify
Suggested settings:
- Build command: `npm run build`
- Publish directory: `dist/`

Ensure `public/data` is committed so Netlify can serve JSON assets.

## Deep links
The app supports `?dest=ICAO` query parameters for direct destination selection.
Netlify does not need special redirects because the app is a single page.

## Data refresh automation
A GitHub Actions workflow exists at `.github/workflows/refresh-data.yml`:
- Runs on a monthly schedule
- Downloads data and rebuilds JSON
- Commits updated JSON files

This keeps the site fresh without manual work.

