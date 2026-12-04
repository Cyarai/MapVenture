import type { NearbyPlaces, Place } from '@/lib/types';

function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export function isDatabaseConfigured(): boolean {
  return supabaseConfig() !== null;
}

export async function readPlacesFromDb(
  geohash: string,
  radius: number
): Promise<NearbyPlaces | null> {
  const cfg = supabaseConfig();
  if (!cfg) return null;

  try {
    const params = new URLSearchParams({
      geohash: `eq.${geohash}`,
      radius_m: `eq.${radius}`,
      select: 'payload,updated_at',
      limit: '1',
    });
    const res = await fetch(`${cfg.url}/rest/v1/places_cache?${params}`, {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ payload: NearbyPlaces; updated_at: string }>;
    const row = rows[0];
    if (!row) return null;
    if (Date.now() - new Date(row.updated_at).getTime() > CACHE_TTL_MS) return null;
    return row.payload;
  } catch {
    return null;
  }
}

export async function writePlacesToDb(
  geohash: string,
  lat: number,
  lng: number,
  radius: number,
  payload: NearbyPlaces
): Promise<void> {
  const cfg = supabaseConfig();
  if (!cfg) return;

  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };

  try {
    await fetch(`${cfg.url}/rest/v1/places_cache?on_conflict=geohash,radius_m`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        geohash,
        radius_m: radius,
        location: `SRID=4326;POINT(${lng} ${lat})`,
        payload,
        updated_at: new Date().toISOString(),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });

    const flatten = (items: Place[], category: 'landmark' | 'eat' | 'thing') =>
      items.map((item) => ({
        id: item.id,
        category,
        name: item.name,
        description: item.description,
        photo_url: item.photoUrl ?? null,
        location: `SRID=4326;POINT(${item.lng} ${item.lat})`,
        lat: item.lat,
        lng: item.lng,
        updated_at: new Date().toISOString(),
      }));

    const rows = [
      ...flatten(payload.landmarks, 'landmark'),
      ...flatten(payload.eat, 'eat'),
      ...flatten(payload.things, 'thing'),
    ];

    if (rows.length > 0) {
      await fetch(`${cfg.url}/rest/v1/places?on_conflict=id`, {
        method: 'POST',
        headers,
        body: JSON.stringify(rows),
        cache: 'no-store',
        signal: AbortSignal.timeout(3000),
      });
    }
  } catch {
    /* Persistence is best-effort; live responses never fail on DB issues. */
  }
}
