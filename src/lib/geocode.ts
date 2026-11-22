/**
 * Geocode a place name using Nominatim (OpenStreetMap).
 * Respects the 1-request-per-second rate limit.
 * Only call on explicit search, never keystroke-by-keystroke.
 */
let lastCall = 0;

export async function geocode(query: string): Promise<{
  lat: number;
  lng: number;
  displayName: string;
} | null> {
  // Enforce 1 req / sec rate limit
  const now = Date.now();
  const wait = Math.max(0, 1100 - (now - lastCall));
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastCall = Date.now();

  try {
    const params = new URLSearchParams({
      format: 'json',
      q: query,
      limit: '1',
    });

    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      {
        headers: {
          'User-Agent': 'Mapventure/1.0 (personal-project)',
        },
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    if (!data.length) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name,
    };
  } catch {
    return null;
  }
}

