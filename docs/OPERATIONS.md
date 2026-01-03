# Operations

## Refresh cadence
- Recommended: monthly, after the last day of the month
- The pipeline selects the latest full month available

## Monitoring
- Check `public/data/meta.json` for:
  - `window`
  - `days_present` and `days_expected`
  - `routes_count`

If `days_present < days_expected`, the data source may have missing days.

## Data size
- `airports.min.json`: ~1-2 MB
- `routes_by_dest.min.json`: ~5-6 MB
- With gzip on the CDN, payloads are manageable on mobile

## Fail-safe behavior
If data refresh fails:
- The site continues to serve the last successful `public/data` output
- The GitHub Actions workflow should stop without pushing

## Change management
If you change datasets or schemas:
- Update `scripts/source_config.json`
- Verify `routes_origin_field` and `routes_destination_field`
- Rebuild JSON and test locally before deploying

