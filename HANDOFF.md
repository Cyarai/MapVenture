# Mapventure – Handoff Guide for the Next AI Agent
**Updated:** November 22, 2026  
**Project Owner:** Ea (Developer building personal web projects)  
**Current Phase:** Phase 2 (Real Map Setup & Next.js Scaffolding) & Prototype Modularization Completed

---

## 1. Executive Summary & Vision

Mapventure is a modern, responsive travel website and application for discovering domestic and international destinations. 
The core interaction loop:
1. User searches a place or drops a pin on a realistic map.
2. The map flies smoothly to that location.
3. The app presents the **top landmark**, along with curated recommendations for **Where to eat** and **Other things to do**.
4. **New Feature (QuickSnap / My Day):** Travelers can upload/snap photos at locations to create "I've been here" posts (Instagram Stories/MyDay-style tagging), visible to friends and fellow travelers.

---

## 2. What Has Been Completed So Far

### A. Prototype Clean-up & Modularization
The original single-file HTML prototype (`prototype/mapventure.html`) has been cleanly separated into three modular, formatted files:
- [`prototype/mapventure.html`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/mapventure.html): Semantic markup, modal dialogs (`<dialog>`), accessible inputs, and CDN dependencies (ECharts).
- [`prototype/style.css`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/style.css): Follows Emil Kowalski's design-engineering principles (custom easing, CSS transitions with `@starting-style`, dark mode, pointer/hover media queries).
- [`prototype/app.js`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/app.js): City dataset, Haversine formula, ECharts world map interaction, and full QuickSnap local storage flow.

### B. Phase 2: Next.js + TypeScript + MapLibre Architecture
The production-ready Next.js project is fully scaffolded in the repository root:
- **Framework:** Next.js 14 (App Router) + TypeScript.
- **Realistic Map Engine ([`src/components/MapView.tsx`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/src/components/MapView.tsx)):**
  - Powered by **MapLibre GL JS**.
  - **Realistic Map Tiles:** CARTO Voyager raster tiles (OpenStreetMap-based, production-friendly).
  - **Satellite View Toggle:** One-click switcher to Esri World Imagery high-resolution satellite tiles.
  - Interactive city markers with hover states and smooth camera flight (`map.flyTo`).
- **Global Search & Geocoding ([`src/lib/geocode.ts`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/src/lib/geocode.ts)):**
  - Instant local search for curated seed cities.
  - OpenStreetMap Nominatim geocoding for any place on Earth (enforces 1 req/sec rate limit; triggered on submit only, never keystroke-by-keystroke).
- **Result Presentation ([`src/components/ResultCard.tsx`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/src/components/ResultCard.tsx)):**
  - **Real-time Live Weather Widget ([`src/components/WeatherWidget.tsx`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/src/components/WeatherWidget.tsx)):** Live temperature (°C), weather condition, condition emoji, humidity, wind speed, and "Live" status badge powered by Open-Meteo.
  - Top landmark banner with image support + fallback generative gradient placeholders.
  - 3-column responsive layout: 🏛 Landmarks, 🍽 Where to eat, ✨ Also nice.
  - Nearest city distance chips if pinning outside curated areas.
- **Traveler Social / QuickSnap ([`src/components/SnapFeed.tsx`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/src/components/SnapFeed.tsx)):**
  - Client-side image compression using `createImageBitmap` and `<canvas>` (caps at 1080px, JPEG 0.82).
  - Location tagging & 140-char captioning.
  - Horizontal story strip for city-specific snaps + global "My Day" recent snaps carousel.
  - Modal viewing and deletion.

---

## 3. Strict Design Rules to Maintain (Emil Kowalski Principles)

1. **Button press physics:** `transform: scale(0.97)` on active press (160ms, custom ease-out).
2. **Shared easing:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. Never use `ease-in` for UI.
3. **Hover states:** Enclosed in `@media (hover: hover) and (pointer: fine)`.
4. **Transition cleanliness:** Never use `transition: all`. Explicitly list properties (`transform`, `opacity`, `border-color`).
5. **Entrances & Exits:**
   - Use `@starting-style` with staggered delays (30ms–80ms increments).
   - Never scale from 0. Start from `scale(0.9)` or higher.
   - Exits must be faster than entrances.
6. **Accessibility & Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling translation/scale jumps and using subtle opacity fades.

---

## 4. Project Structure Overview

```text
Mapventure/
├── prototype/                      # Standalone zero-dependency prototype
│   ├── mapventure.html             # Main HTML file
│   ├── style.css                   # Separated CSS styles
│   └── app.js                      # Separated JS logic
├── src/
│   ├── app/
│   │   ├── globals.css             # Design tokens & styles adhering to Kowalski principles
│   │   ├── layout.tsx              # Root HTML & metadata
│   │   └── page.tsx                # Main application page
│   ├── components/
│   │   ├── MapView.tsx             # MapLibre GL map & satellite switcher
│   │   ├── SearchBar.tsx           # Search input with geocoding & dropdown
│   │   ├── ResultCard.tsx          # Destination summary card & recommendations
│   │   ├── ZoomControls.tsx        # In/Out/Reset & Satellite toggle
│   │   └── SnapFeed.tsx            # QuickSnap / My Day photo tagging & feed
│   ├── data/
│   │   └── cities.ts               # Seed data for 8 curated cities
│   └── lib/
│       ├── geo.ts                  # Haversine distance calculations
│       ├── geocode.ts              # Nominatim geocoder with rate limiter
│       └── types.ts                # TypeScript interfaces
├── package.json
├── tsconfig.json
├── next.config.mjs
└── HANDOFF.md                      # This document
```

---

## 5. Next Steps for the Next AI Agent

### Priority 1: Phase 3 – Live Places & Photo API
- [ ] **Endpoint:** Implement `GET /api/places?lat=&lng=&radius=` route in Next.js (`src/app/api/places/route.ts`).
- [ ] **Data Source Decision (Discuss with Ea first):**
  - *Option A:* OpenStreetMap Overpass API (free, community-driven, no ratings).
  - *Option B:* Wikipedia / Wikidata API (free descriptions and public domain Wikimedia photos for landmarks).
  - *Option C:* Google Places API or Foursquare Places (highest quality, paid, requires API key and storage compliance).
- [ ] **Photo Fetching:** Integrate Wikimedia Commons or Unsplash API to populate `photoUrl` dynamically for searched landmarks instead of placeholder gradients.
- [ ] **Server Secrets:** Keep all API keys in `.env.local` — never expose them in client bundles.

### Priority 2: Phase 4 – Scalability & Backend Storage
- [ ] Set up PostgreSQL + PostGIS for spatial queries (`ST_DWithin`, spatial indexing).
- [ ] Redis caching for geocoded queries and place responses keyed by geohash (~5-character precision).
- [ ] Rate limiting per IP.

### Priority 3: Phase 5 – User Accounts & Cloud QuickSnap
- [ ] Replace `localStorage` in `SnapFeed.tsx` with cloud object storage (e.g., Cloudinary or Supabase/S3).
- [ ] User authentication (Auth0 / Supabase / NextAuth).
- [ ] Friend feed and user profile "been there" passport badges.

---

## 6. How to Run & Test

### Run Next.js Application:
```powershell
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Run Standalone Prototype:
```powershell
Start-Process "prototype\mapventure.html"
```

