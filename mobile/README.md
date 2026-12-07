# Mapventure mobile

The native iOS and Android app for Mapventure, built with Expo and React Native. It offers the same features as the web app: a world map with street and satellite views, search and pin drop, live weather, a ranked guide to nearby landmarks, places to eat and things to do with photos, open-now and diet filters, geotagged photo snaps with captions on the map, and a Trip replay.

## How it fits together

The app is a client. Places, search and reverse lookups come from the web app's `/api` routes, which hold every secret (database, cache and photo keys). Weather is read directly from Open-Meteo, which needs no key. Snaps and their photos never leave the phone.

## Requirements

- Node.js 20.9 or later
- Android Studio (Android) or Xcode on macOS (iOS)
- A deployed copy of the Mapventure web app (see the root README)

The map uses a native library, so the app runs in a development build. It does not run in Expo Go.

## Setup

```bash
cd mobile
npm install
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `.env` to the address of your deployed web app. Use `https`. Values prefixed `EXPO_PUBLIC_` are bundled into the app, so never put a secret in them.

Then build and run:

```bash
npm run android   # or: npm run ios
npm start         # start the development server for an installed build
```

Other scripts: `npm run typecheck` checks the types, and `npm run prebuild` regenerates the native projects, which are not committed.

## Permissions

| Permission | Why |
| --- | --- |
| Location (while in use) | Places snaps on the map and finds what is near you |
| Camera | Takes photos for snaps |
| Photo library (only photos you pick) | Adds existing photos to your map |

## Structure

```text
App.tsx              Screen state and wiring
src/
  api.ts             Calls to the web app's API routes
  config.ts          API address, map style, limits
  snaps.ts           Private photo storage and snap list
  location.ts        Device position
  components/        Map, bottom sheet, search, guide, snaps, replay
```

## Release builds

Use [EAS Build](https://docs.expo.dev/build/introduction/) or a local build. Set a real application identifier in `app.json` first, and keep signing keys outside the repository. The `.gitignore` already excludes keystores, certificates and store credentials.
