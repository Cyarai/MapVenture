# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security

- Upgraded Next.js to 16, React to 19 and MapLibre GL JS to 5, which removes every vulnerability reported by `npm audit` for the web app.
- Added security headers: frame blocking, content-type protection, referrer and permissions policies, HSTS in production, an enforced base content security policy and a report-only resource policy.
- Row Level Security is now enabled on every database table with no public policies, and public roles lose all privileges on the tables and the search function. Run the new access-control section of `db/schema.sql` on existing databases.
- Disabled the unused image optimizer and the `X-Powered-By` header.
- Hardened `.gitignore` for environment files, keys, certificates, store credentials, database dumps and backups, for the web app and the mobile app.
- Added `SECURITY.md`.

### Added

- Filters and open-now status for the guide and the map pins, in the web and mobile apps: Open now, Vegetarian, Vegan, Halal and Wheelchair access. Opening hours are judged in the place's own local time, and rows show "Open now · until 22:00" or "Closed · opens 09:00" with text badges for diet and access. Places with no data for a filter are left out of that filter and never marked as unavailable, and hours the parser cannot read confidently are shown as unclear.
- Native iOS and Android app in `mobile/`, built with Expo and React Native, with the same features as the web app: map and satellite views, search and pin drop, weather, ranked nearby guide with photos, geotagged snaps with captions, and Trip replay. Photos are stored in the app's private storage, and the app reads a photo's own location when it has one.
- Photo snaps are saved at the location where they were taken (device location or the pinned place) and shown on the map as photo markers.
- Snap markers show their caption as a compact label that appears at street-level zoom and hides itself when it would overlap another label or photo.
- Live place guides from OpenStreetMap through a cached, rate-limited `/api/places` route, with the curated city guides as a fallback.
- Landmark photos and summaries from Wikipedia, resolved from the place's link or by matching article name and coordinates.
- Phase 4 backend scalability: 5-character geohash caching, server-side `/api/geocode` and `/api/reverse` routes, shared cache and rate-limit layer with optional Upstash Redis REST support, PostGIS schema (`db/schema.sql`), and optional Supabase PostGIS persistence.
- User-friendly map upgrades: interactive category-colored markers for landmarks, dining, and activities; map category filter pills; floating place preview cards; list-to-map focus sync; GPS "Near me" locate button; compass reset; distance scale bar; panel collapse/restore toggle; and instant search suggestions with a clear button.
- Trip replay: a Replay button in My Day (shown with two or more located snaps) flies the map through your snaps oldest first, with a card showing each photo, place, caption and time. It has play, pause, previous and next controls, a clickable progress bar, and arrow-key and Escape support. It starts paused for visitors who prefer reduced motion.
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
