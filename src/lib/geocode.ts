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

export async function geocode(query: string): Promise<GeocodeResult | null> {
  const results = await searchGeocode(query);
  return results[0] ?? null;
}

export async function searchGeocode(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  try {
    const params = new URLSearchParams({ q: query });
    const res = await fetch(`/api/geocode?${params}`, { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: GeocodeResult[] };
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<ReversePlaceResult | null> {
  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
    });
    const res = await fetch(`/api/reverse?${params}`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as ReversePlaceResult;
  } catch {
    return null;
  }
}
