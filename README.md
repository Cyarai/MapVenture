
# MapVenture
# 🌍 Mapventure – Discover Your Next Journey

Mapventure is a travel discovery app built around one idea: a place should explain itself the moment you point at it.

## Vision

Planning a trip usually means juggling a map, a weather site, a list of sights, and a camera roll. Mapventure brings these into one view. Open the map, choose a place, and see what it is like right now and what is worth doing there. The photos you take along the way stay on the map, at the spot where you took them, so a trip becomes a map you can look back on.

The product is built on open data and free services, so anyone can run it without paid keys or accounts.

## How it works

1. **Find a place.** Search for any destination, or tap anywhere on the world map to drop a pin.
2. **See it now.** The map flies to the pin and shows the current weather.
3. **Know what to do.** Nearby landmarks, places to eat, and things to do appear in a guide, with photos and short summaries where they are available.
4. **Snap it.** Take or upload a photo and add an optional place name and caption. The snap is saved on the map at the location where it was taken, with its caption shown beside it.
5. **Look back.** Your snaps stay on the map, and the My Day strip takes you back to any of them.

## Getting started

Requires Node.js 18.17 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. Set `MAPVENTURE_CONTACT` in `.env.local` to your repository URL or an email address, as the OpenStreetMap and Wikimedia usage policies require. Location features need `https://` or `localhost`.

## Data sources

- Map tiles: &copy; [CARTO](https://carto.com/), &copy; [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Satellite imagery: &copy; Esri, Maxar, Earthstar Geographics
- Places: &copy; OpenStreetMap contributors (ODbL), via the [Overpass API](https://overpass-api.de/)
- Photos and summaries: [Wikipedia](https://www.wikipedia.org/) and Wikimedia Commons (text CC BY-SA, images under their own licenses)
- Weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)

## Author

Built by Ea.
