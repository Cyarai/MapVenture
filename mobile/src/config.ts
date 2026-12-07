/**
 * Base URL of the deployed Mapventure web app. Its /api routes serve places,
 * search and reverse lookups, and hold every secret (database, cache and photo
 * service keys), so none of them ever ship inside this app.
 *
 * EXPO_PUBLIC_* values are bundled into the app and are public by design.
 */
const raw = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

function isAllowed(url: string): boolean {
  if (url.startsWith('https://')) return true;
  // Plain http is only tolerated while developing.
  return __DEV__ && url.startsWith('http://');
}

export const API_URL = isAllowed(raw) ? raw : '';
export const API_CONFIGURED = API_URL.length > 0;

export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const SATELLITE_MAX_TILE_ZOOM = 17;
export const MAX_SNAPS = 30;

/** Only https images are rendered, so a bad API response cannot load local files. */
export function safeImageUrl(url?: string): string | undefined {
  return url && url.startsWith('https://') ? url : undefined;
}
