import { API_CONFIGURED, API_URL } from './config';
import type { NearbyPlaces } from './types';

export interface GeocodeResult {
  lat: number;
  lng: number;
  name: string;
  subtitle: string;
  displayName: string;
}

export interface ReversePlaceResult {
  name: string;
  subtitle: string;
}

async function getJson<T>(path: string, params: Record<string, string>, timeoutMs = 20000, signal?: AbortSignal): Promise<T | null> {
  if (!API_CONFIGURED) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(`${API_URL}${path}?${new URLSearchParams(params)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function searchGeocode(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  const data = await getJson<{ results?: GeocodeResult[] }>('/api/geocode', { q: query }, 15000, signal);
  return Array.isArray(data?.results) ? data.results : [];
}

export async function reverseGeocode(lat: number, lng: number): Promise<ReversePlaceResult | null> {
  return getJson<ReversePlaceResult>('/api/reverse', { lat: String(lat), lng: String(lng) }, 15000);
}

export async function fetchNearby(lat: number, lng: number): Promise<NearbyPlaces | null> {
  return getJson<NearbyPlaces>('/api/places', { lat: String(lat), lng: String(lng) }, 40000);
}
