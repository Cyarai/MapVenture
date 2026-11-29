import type { NearbyPlaces } from './types';

export async function fetchNearby(
  lat: number,
  lng: number
): Promise<NearbyPlaces | null> {
  try {
    const res = await fetch(`/api/places?lat=${lat}&lng=${lng}`);
    if (!res.ok) return null;
    return (await res.json()) as NearbyPlaces;
  } catch {
    return null;
  }
}
