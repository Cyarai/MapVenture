# Mapventure – Master Handoff Guide for the Next AI Agent
**Updated:** November 22, 2026  
**Project Owner:** Ea (Developer building personal web projects)  
**Current Phase:** Phase 2 (Completed) ➔ Transitioning to Phase 3 (Places & Photo API)  

---

## 1. Project Overview & Working Agreements

Mapventure is a travel discovery website and mobile-ready web app for domestic and international trips.

### Core User Loop:
1. **Explore the Map:** The user searches for a destination or drops a pin anywhere on a realistic, hardware-accelerated world map.
2. **Smooth Navigation:** The map camera flies smoothly to the coordinates.
3. **Instant Insights:** The app displays the **current live weather**, **top landmark**, **curated dining spots**, and **notable activities**.
4. **QuickSnap / My Day:** Travelers can capture or upload photos to tag "I've been here", sharing visual memories in a horizontal story strip.

### Working Agreements with Ea:
- **Token Efficiency:** Work in clear, phased steps. Report completed deliverables and keep track of remaining tasks.
- **High Quality & Working Code:** Test builds and components before concluding turns. Ensure code compiles without errors or regressions.
- **Zero Hallucinated Facts:** Never invent place details. Mark demo data clearly until live APIs are wired.
- **Design Engineering:** Strictly adhere to Emil Kowalski's design-engineering principles (see Section 4).
- **Security:** Keep API keys strictly in server-side environment variables (`.env.local`). Never expose them in browser bundles.

---

## 2. Project Architecture & Directory Layout

```text
Mapventure/
├── prototype/                      # Standalone, zero-dependency prototype
│   ├── mapventure.html             # Semantic markup & native dialogs
│   ├── style.css                   # Modern design tokens, glassmorphism & Kowalski animations
│   └── app.js                      # ECharts world map, Open-Meteo live weather & QuickSnap engine
├── src/                            # Production Next.js 14 (App Router) + TypeScript
│   ├── app/
│   │   ├── globals.css             # Unified design system tokens, typography & CSS animations
│   │   ├── layout.tsx              # Root HTML shell, metadata, and stylesheet imports
│   │   └── page.tsx                # Main view orchestrating Map, Search, Weather, and Snaps
│   ├── components/
│   │   ├── MapView.tsx             # MapLibre GL wrapper with Map/Satellite tile switching
│   │   ├── SearchBar.tsx           # Search input with datalist suggestions & geocoding handler
│   │   ├── ResultCard.tsx          # Destination hero photo, weather card & 3-column recommendations
│   │   ├── WeatherWidget.tsx       # Live temperature, humidity, wind & live pulse indicator
│   │   ├── ZoomControls.tsx        # Camera zoom controls & satellite toggle toolbar
│   │   └── SnapFeed.tsx            # QuickSnap image compression, stories strip & light-dismiss modals
│   ├── data/
│   │   └── cities.ts               # Curated seed database for 8 initial world hubs
│   └── lib/
│       ├── geo.ts                  # Haversine spatial distance calculations
│       ├── geocode.ts              # Nominatim geocoder with 1 req/sec rate limiting
│       ├── weather.ts              # Open-Meteo client & WMO condition mapper
│       └── types.ts                # TypeScript domain models (City, Landmark, WeatherData, Snap)
├── .gitignore                      # Clean ignore rules (excludes node_modules, .next, etc.)
├── HANDOFF.md                      # This technical handoff guide
├── README.md                       # Public project documentation & quick-start guide
├── package.json                    # Dependencies & scripts
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## 3. What Has Been Completed (Current State)

### A. Prototype Modularization
The original single-file prototype was split into three formatted, decoupled files inside `prototype/`:
- [`mapventure.html`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/mapventure.html): Accessible markup with `<dialog closedby="any">` for snap sharing and viewing.
- [`style.css`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/style.css): Polished UI with glassmorphic cards, dark mode support, and `--ease-out` physics.
- [`app.js`](file:///c:/Users/My%20PC/OneDrive%20-%20cvsu.edu.ph/Desktop/Mapventure/prototype/app.js): ECharts map, haversine calculations, live Open-Meteo weather pills, and client-side canvas photo compression.

### B. Production Next.js 14 + MapLibre Engine (Phase 2)
- **Realistic Map Streaming:** Implemented via **MapLibre GL JS** (`src/components/MapView.tsx`).
  - **Street Map:** CARTO Voyager tiles based on OpenStreetMap.
  - **Satellite View:** Instant toggle to Esri World Imagery high-resolution satellite tiles.
  - Interactive city markers with hover states and smooth camera flight (`map.flyTo`).
- **Global Search & Geocoding:**
  - Instant local search for curated seed cities.
  - OpenStreetMap Nominatim geocoding (`src/lib/geocode.ts`) for any place on Earth with 1 req/sec rate limit protection.
- **Real-Time Live Weather (Open-Meteo):**
  - Integrated Open-Meteo (`src/lib/weather.ts` & `src/components/WeatherWidget.tsx`) without requiring API keys.
  - Fetches temperature (°C), WMO weather code, adaptive day/night emoji, humidity (%), and wind speed (km/h).
  - Displays a live status indicator with an emerald pulse animation (`● Live`).
- **QuickSnap / My Day Social Story Feed:**
  - Client-side image compression (`createImageBitmap` + canvas to JPEG 0.82) in `src/components/SnapFeed.tsx`.
  - Location tagging, 140-character captioning, per-city story strip, and global recent feed.
  - Accessible modal dialogs with backdrop blur and boundary click detection.
- **UI Modernization & Code Cleanup:**
  - Elevated styling in `src/app/globals.css` with dual-layer shadows, pill chips, and structured recommendation columns.
  - All unnecessary, chatty, and redundant developer comments removed across the entire codebase.
  - Production build (`npm run build`) verified passing with **0 errors, 0 warnings**.
  - Git initialized on branch `main` with clean commits.

---

## 4. Design-Engineering Rules to Uphold (Emil Kowalski Principles)

1. **Button press physics:** `transform: scale(0.97)` on active press (160ms, custom ease-out).
2. **Shared easing:** Use `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. Never use `ease-in` for UI.
3. **Hover states:** Wrap inside `@media (hover: hover) and (pointer: fine)`.
4. **Transition cleanliness:** Never write `transition: all`. Explicitly name transitioning properties (`transform`, `opacity`, `background-color`, `border-color`).
5. **Entrances & Exits:**
   - Use CSS `@starting-style` with staggered delays (40ms–180ms increments).
   - Never animate from `scale(0)`; start from `scale(0.85)` or higher with opacity.
   - Exits must be faster than entrances.
6. **Accessibility & Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling movement/scaling and maintaining gentle opacity fades.
7. **Dialogs & Modals:**
   - Always open modals with `showModal()`.
   - Use `overscroll-behavior: contain` on both `dialog:modal` and `dialog::backdrop` to prevent page scroll chaining.
   - Support light dismiss (`closedby="any"` with fallback coordinate boundary detection).

---

## 5. Next Steps for the Next AI Agent

### Priority 1: Phase 3 – Live Places & Photo API Integration
Currently, the app relies on the 8 curated cities in `src/data/cities.ts`. Phase 3 connects real places and photos:
- [ ] **Create Places API Route:** Implement `GET /api/places?lat=&lng=&radius=` in Next.js (`src/app/api/places/route.ts`).
- [ ] **Data Source Selection (Consult with Ea before coding):**
  - *Option A:* OpenStreetMap Overpass API (free, open data, no ratings).
  - *Option B:* Wikipedia / Wikidata API (free descriptions + public-domain Wikimedia Commons images for landmarks).
  - *Option C:* Google Places or Foursquare API (commercial grade, paid, requires API key and storage term compliance).
- [ ] **Real Landmark Photos:** Replace placeholder gradient figures in `ResultCard.tsx` with live photos fetched from the Wikimedia Commons or Unsplash API.
- [ ] **Server Secrets:** Store all API credentials strictly in `.env.local`.

### Priority 2: Phase 4 – Scalability & Backend Infrastructure
- [ ] **Database Setup:** PostgreSQL with PostGIS extension for spatial queries (`ST_DWithin` and spatial indexing).
- [ ] **Redis Caching:** Cache geocoded responses and places data by geohash (~5-character precision) to avoid redundant third-party API calls.
- [ ] **Rate Limiting:** Implement IP-based rate limiting on `/api/places` using Upstash or Redis.

### Priority 3: Phase 5 – User Accounts & Cloud Media Storage
- [ ] **Cloud Storage for QuickSnap:** Replace `localStorage` in `SnapFeed.tsx` with cloud uploads (e.g. Supabase Storage, Cloudinary, or AWS S3).
- [ ] **Authentication:** Implement user sign-in (Supabase Auth, NextAuth, or Auth0) to allow users to follow friends and view personalized "My Day" feeds.
- [ ] **Passport Badges:** Profile page displaying visited cities and landmark stamps.

---

## 6. How to Run & Verify

### Next.js Production Web App:
```powershell
npm install
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)**.

To verify a clean production build:
```powershell
npm run build
```

### Standalone Prototype:
```powershell
Start-Process "prototype\mapventure.html"
```
Or double-click `prototype/mapventure.html` in your file explorer.
