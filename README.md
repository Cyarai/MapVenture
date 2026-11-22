<<<<<<< HEAD
# MapVenture
=======
# 🌍 Mapventure – Discover Your Next Journey

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-4.7-blueviolet?style=for-the-badge&logo=maplibre)](https://maplibre.org/)
[![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-CARTO_Tiles-green?style=for-the-badge&logo=openstreetmap)](https://openstreetmap.org/)
[![Open--Meteo](https://img.shields.io/badge/Open--Meteo-Live_Weather-orange?style=for-the-badge)](https://open-meteo.com/)

**Mapventure** is a modern, high-performance travel exploration web application designed for discovering domestic and international destinations. Pin any location on an interactive, realistic world map or search globally to instantly discover **top landmarks**, **famous dining spots**, **local activities**, and **real-time live weather**, accompanied by **QuickSnap (My Day)** traveler stories.

---

## ✨ Features & Capabilities

### 🗺️ Realistic Interactive Map Engine
- **Vector & Raster Map Streaming:** Powered by **MapLibre GL JS**, rendering smooth, hardware-accelerated mapping.
- **Dual Map Perspectives:**
  - **🗺️ Street / Terrain View:** Clean, high-legibility CARTO Voyager tiles based on OpenStreetMap data.
  - **🛰️ Satellite View:** One-click toggle to high-resolution satellite imagery from Esri World Imagery.
- **Fluid Camera Movements:** Animated zoom and flight curves (`map.flyTo`) adhering to Emil Kowalski design principles, with automatic reduction for users requesting reduced motion.

### 🔍 Global Geocoding & Local Search
- **Instant Local Suggestions:** Curated seed destinations (Paris, Tokyo, New York, Rome, Manila, Cairo, Sydney, Rio de Janeiro).
- **Worldwide Nominatim Geocoding:** Search any address, landmark, town, or country across the globe with automated rate-limiting protection (1 req/sec).
- **Proximity Intelligence:** Calculates Haversine distances to nearest curated hubs when pinning outside major cities.

### ☀️ Real-Time Live Weather (Open-Meteo)
- **Zero API Key Requirement:** Integrates Open-Meteo for non-commercial, privacy-respecting real-time weather.
- **Full Meteorological Overview:** Live temperature (°C), WMO weather condition with contextual day/night emoji, relative humidity (%), and wind speed (km/h).
- **Live Status Indicator:** Real-time pulse tag ensuring travelers know current atmospheric conditions before planning trips.

### 📸 QuickSnap & "My Day" Traveler Tagging
- **"I've Been Here" Verification:** Travelers can snap or upload photos tagged directly to landmarks and cities.
- **Client-Side Image Optimization:** Real-time canvas compression (`createImageBitmap` + canvas JPEG compression capped at 1080px, 0.82 quality) preventing memory bottlenecks.
- **Story Strips & Modals:** Instagram Stories-style horizontal scrolling strips for city-specific memories and a global "My Day" traveler feed.
- **Modern Dialogs:** Native `<dialog>` implementation with light-dismiss (`closedby="any"` with boundary fallback) and backdrop blur.

### 🎨 Design Engineering (Emil Kowalski Principles)
- **Custom Easing Curve:** All interactive UI transitions utilize `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. No harsh linear or `ease-in` jumps.
- **Haptic Press Physics:** Buttons scale to `0.97` on press (`160ms`) for a tactile, native-app feel.
- **Modern CSS Overlays:** `@starting-style` transitions for staggered element entrances (40ms–230ms intervals) without layout shift.
- **Accessible & Adaptive:** Full dark mode support, screen-reader landmarks, and `@media (prefers-reduced-motion)` fallbacks.

---

## 🏗️ Project Architecture

```text
Mapventure/
├── prototype/                      # Zero-dependency, standalone prototype
│   ├── mapventure.html             # Clean HTML markup & modal dialogs
│   ├── style.css                   # Professional modern CSS & design tokens
│   └── app.js                      # ECharts engine, live weather & QuickSnap logic
├── src/                            # Production Next.js 14 App Router
│   ├── app/
│   │   ├── globals.css             # Design system tokens, shadows & Kowalski motion
│   │   ├── layout.tsx              # Root HTML layout and metadata
│   │   └── page.tsx                # Main view connecting Map, Search, Card & Snaps
│   ├── components/
│   │   ├── MapView.tsx             # MapLibre GL instance, city markers, style switcher
│   │   ├── SearchBar.tsx           # Search input with datalist & geocoding handler
│   │   ├── ResultCard.tsx          # Destination hero photo, weather, recommendations
│   │   ├── WeatherWidget.tsx       # Live temperature, humidity, wind & conditions
│   │   ├── ZoomControls.tsx        # Floating map navigation & satellite toggle
│   │   └── SnapFeed.tsx            # QuickSnap upload, image compression & stories
│   ├── data/
│   │   └── cities.ts               # Seed data for curated destinations
│   └── lib/
│       ├── geo.ts                  # Haversine distance algorithm
│       ├── geocode.ts              # Nominatim geocoder with rate limiter
│       ├── weather.ts              # Open-Meteo client & WMO condition mapper
│       └── types.ts                # TypeScript domain models
├── HANDOFF.md                      # Detailed technical guide for AI & developers
├── package.json                    # Project dependencies & scripts
├── tsconfig.json                   # TypeScript configuration
└── next.config.mjs                 # Next.js configuration
```

---

## ⚡ Quick Start

### 1. Run the Next.js Web App

Ensure you have **Node.js (v18+)** installed:

```bash
# Navigate to the repository
cd Mapventure

# Install dependencies
npm install

# Start development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### 2. Run the Standalone Prototype (Zero Setup)

If you want to view the standalone client-side prototype without installing Node packages:

```powershell
# Open prototype in default browser (Windows)
Start-Process "prototype\mapventure.html"
```
Or simply double-click `prototype/mapventure.html`.

---

## 🗺️ Roadmap & Phase Status

| Phase | Description | Status |
|---|---|---|
| **Phase 1** | Core Prototype: Interactive map, pin dropping, curated city recommendations | ✅ Completed |
| **Phase 2** | Production Stack: Next.js 14, TypeScript, MapLibre GL, CARTO & Esri satellite tiles, Open-Meteo live weather, QuickSnap | ✅ Completed |
| **Phase 3** | Live Places & Photo API: Wikipedia / Wikidata / Unsplash dynamic photo feeds & server-side endpoints | 🔄 Next Up |
| **Phase 4** | Scalability: PostgreSQL with PostGIS spatial indexing, Redis caching for geocoding, CDN asset delivery | 📋 Planned |
| **Phase 5** | Social & Cloud Storage: User authentication, cloud image hosting (Cloudinary/S3), traveler passport badges | 📋 Planned |
| **Phase 6** | Cross-Platform: React Native (Expo) mobile app with offline map caching | 📋 Planned |
| **Phase 7** | Quality Assurance: End-to-end tests, WCAG AA accessibility audit, analytics | 📋 Planned |

---

## 🛡️ Attribution & Licenses

- **Map Tiles:** © [CARTO](https://carto.com/) / © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Satellite Imagery:** © [Esri](https://www.esri.com/) — Source: Esri, Maxar, Earthstar Geographics.
- **Live Weather:** © [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- **Design Philosophy:** Inspired by [Emil Kowalski's](https://emilkowal.ski/) design-engineering principles.

---

## 👨‍💻 Author

Developed with care by **Ea**.
>>>>>>> 1054ee5 (feat(phase-2): initial setup with Next.js, MapLibre GL, real-time weather, and QuickSnap)
