# Mapventure

Mapventure is a travel discovery app built around one idea: a place should explain itself the moment you point at it.

## Vision

Planning a trip usually means juggling a map, a weather site, a list of sights, and a camera roll. Mapventure brings these into one view. Open the map, choose a place, and see what it is like right now and what is worth doing there. The photos you take along the way stay on the map, at the spot where you took them, so a trip becomes a map you can look back on.

The product is built on open data and free services, so anyone can run it without paid keys or accounts.

## How it works

1. **Find a place.** Search for any destination, or tap anywhere on the world map to drop a pin.
2. **See it now.** The map flies to the pin and shows the current weather. Switch between a street map and satellite imagery.
3. **Know what to do.** Nearby landmarks, places to eat, and things to do appear in a guide, ranked by how well documented each place is, with a picture for every recommendation. Photos come from the place's own listing, its Wikipedia article, or a Wikipedia article at the same coordinates. Places without a photo show a category tile. Filter by Open now, Vegetarian, Vegan, Halal or Wheelchair access, and the map pins follow the filters.
4. **Snap it.** Take or upload a photo and add an optional place name and caption. The snap is saved on the map at the location where it was taken, with its caption shown beside it.
5. **Look back.** Your snaps stay on the map, and the My Day strip takes you back to any of them. With two or more snaps, press Replay to fly through them in order, one photo, place and caption at a time.

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. Set `MAPVENTURE_CONTACT` in `.env.local` to your repository URL or an email address, as the OpenStreetMap and Wikimedia usage policies require. Location features need `https://` or `localhost`.

The satellite layer uses Esri World Imagery, which is free under Esri's terms with a free ArcGIS developer account, no revenue from the app, under one million tiles a month, and the Esri credit kept visible.

## Mobile app

A native iOS and Android app with the same features lives in [`mobile/`](mobile/). It uses this project's API for places and search, so deploy the web app first. See [`mobile/README.md`](mobile/README.md).

## Security

Secrets stay on the server, the database is private, and snaps stay on the device. See [`SECURITY.md`](SECURITY.md).

## Data sources

- Map: [OpenFreeMap](https://openfreemap.org/), &copy; [OpenMapTiles](https://openmaptiles.org/), &copy; [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Satellite imagery: &copy; Esri, Maxar, Earthstar Geographics
- Places: &copy; OpenStreetMap contributors (ODbL), via the [Overpass API](https://overpass-api.de/)
- Photos and summaries: [Wikipedia](https://www.wikipedia.org/) and Wikimedia Commons, found by name and by coordinates (text CC BY-SA, images under their own licenses)
- Street-level photos (optional): [Mapillary](https://www.mapillary.com/) contributors (CC BY-SA), enabled with an access token
- Weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)

## Author

Built by Excel Montenegro.
