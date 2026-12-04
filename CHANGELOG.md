# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Photo snaps are saved at the location where they were taken (device location or the pinned place) and shown on the map as photo markers.
- Snap markers show their caption as a compact label that appears at street-level zoom and hides itself when it would overlap another label or photo.
- Live place guides from OpenStreetMap through a cached, rate-limited `/api/places` route, with the curated city guides as a fallback.
- Landmark photos and summaries from Wikipedia, resolved from the place's link or by matching article name and coordinates.
- Phase 4 backend scalability: 5-character geohash caching, server-side `/api/geocode` and `/api/reverse` routes, shared cache and rate-limit layer with optional Upstash Redis REST support, PostGIS schema (`db/schema.sql`), and optional Supabase PostGIS persistence.
- User-friendly map upgrades: interactive category-colored markers for landmarks, dining, and activities; map category filter pills; floating place preview cards; list-to-map focus sync; GPS "Near me" locate button; compass reset; distance scale bar; panel collapse/restore toggle; and instant search suggestions with a clear button.
- Pictures for every recommendation: photos for landmarks, places to eat, and things to do, taken from the place's own Wikimedia Commons file, its Wikipedia article, or a Wikipedia article at the same coordinates. A category tile is shown when no photo exists, and the photo sources are credited under each list.
- Optional street-level photos from Mapillary for places without another picture, enabled with `MAPILLARY_ACCESS_TOKEN`.
- Cached guides carry a format version so guides stored before this change are refreshed automatically.
- `.env.example` with contact and optional Phase 4 Redis/Supabase settings.
- `.gitattributes` to keep line endings consistent.

### Changed

- Recommendations are ranked by documentation signals (Wikipedia, Wikidata, heritage listings, photos, opening hours, website) instead of distance alone, and the hero photo is shown on every tab.
- Street map now uses OpenFreeMap vector tiles instead of CARTO raster tiles, with no API key required.
- Satellite imagery is capped at zoom 17 to avoid empty tiles at high zoom.
- Interface redesigned: warm paper palette, numbered list rows, underlined tabs, and a compact My Day strip. Weather emoji and placeholder images were removed.
- Snap storage drops the oldest snaps when the browser quota is exceeded and reports when a snap cannot be saved.
- Weather and place requests ignore responses for pins that are no longer selected.
- README rewritten to describe the vision and the main flow.

### Removed

- Duplicate `prototype/src` directory and a platform-specific block in the prototype script.
