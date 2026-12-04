import { NextRequest, NextResponse } from 'next/server';
import { cacheGet, cacheSet } from '@/lib/server/cache';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_TTL_SECONDS = 24 * 60 * 60;
const RATE_LIMIT = 30;
const RATE_WINDOW_SECONDS = 60;
const USER_AGENT = `Mapventure/0.4 (${
  process.env.MAPVENTURE_CONTACT || 'https://github.com/'
})`;

export interface GeocodeMatch {
  lat: number;
  lng: number;
  name: string;
  subtitle: string;
  displayName: string;
}

let lastUpstreamCall = 0;

async function throttleNominatim() {
  const now = Date.now();
  const wait = Math.max(0, 1050 - (now - lastUpstreamCall));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastUpstreamCall = Date.now();
}

interface NominatimItem {
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    country?: string;
  };
}

function formatMatch(item: NominatimItem): GeocodeMatch {
  const parts = item.display_name.split(',').map((s) => s.trim()).filter(Boolean);
  const name =
    item.name ||
    item.address?.city ||
    item.address?.town ||
    item.address?.village ||
    parts[0] ||
    item.display_name;
  const subParts = [
    item.address?.state,
    item.address?.country,
  ].filter(Boolean);
  const subtitle =
    subParts.length > 0
      ? subParts.join(', ')
      : parts.slice(1, 3).join(', ');
  return {
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    name,
    subtitle,
    displayName: item.display_name,
  };
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const { limited } = await checkRateLimit('geocode', ip, RATE_LIMIT, RATE_WINDOW_SECONDS);
  if (limited) {
    return NextResponse.json(
      { error: 'Too many search requests. Try again shortly.' },
      { status: 429 }
    );
  }

  const raw = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (raw.length < 2 || raw.length > 120) {
    return NextResponse.json({ error: 'Query must be 2–120 characters.' }, { status: 400 });
  }

  const normalized = raw.toLowerCase().replace(/\s+/g, ' ');
  const cacheKey = `geo:q:${normalized}`;

  const cached = await cacheGet<GeocodeMatch[]>(cacheKey);
  if (cached) {
    return NextResponse.json(
      { results: cached },
      { headers: { 'Cache-Control': 'public, max-age=600', 'X-Cache': 'HIT' } }
    );
  }

  try {
    await throttleNominatim();
    const params = new URLSearchParams({
      format: 'jsonv2',
      addressdetails: '1',
      q: raw,
      limit: '5',
    });

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: 'Geocoder unavailable.' }, { status: 502 });
    }

    const data = (await res.json()) as NominatimItem[];
    const results = data
      .map(formatMatch)
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

    await cacheSet(cacheKey, results, CACHE_TTL_SECONDS);
    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, max-age=600', 'X-Cache': 'MISS' } }
    );
  } catch {
    return NextResponse.json({ error: 'Geocoder unavailable.' }, { status: 502 });
  }
}
