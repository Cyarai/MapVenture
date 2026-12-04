import { NextRequest, NextResponse } from 'next/server';
import { cacheGet, cacheSet } from '@/lib/server/cache';
import { encodeGeohash } from '@/lib/server/geohash';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_TTL_SECONDS = 24 * 60 * 60;
const RATE_LIMIT = 40;
const RATE_WINDOW_SECONDS = 60;
const USER_AGENT = `Mapventure/0.4 (${
  process.env.MAPVENTURE_CONTACT || 'https://github.com/'
})`;

export interface ReversePlace {
  name: string;
  subtitle: string;
}

interface NominatimReverse {
  name?: string;
  display_name?: string;
  address?: {
    attraction?: string;
    tourism?: string;
    neighbourhood?: string;
    suburb?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country?: string;
    ocean?: string;
    sea?: string;
  };
}

function summarize(data: NominatimReverse): ReversePlace | null {
  const a = data.address;
  if (!a) {
    if (!data.display_name) return null;
    const parts = data.display_name.split(',').map((s) => s.trim());
    return {
      name: parts[0] || 'Pinned location',
      subtitle: parts.slice(1, 3).join(', '),
    };
  }

  const primary =
    a.city ||
    a.town ||
    a.village ||
    a.municipality ||
    a.suburb ||
    a.neighbourhood ||
    a.county ||
    a.state ||
    a.ocean ||
    a.sea ||
    data.name;

  if (!primary) return null;

  const secondaryParts = [
    a.state && a.state !== primary ? a.state : null,
    a.country && a.country !== primary ? a.country : null,
  ].filter(Boolean);

  return {
    name: primary,
    subtitle: secondaryParts.join(', '),
  };
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const { limited } = await checkRateLimit('reverse', ip, RATE_LIMIT, RATE_WINDOW_SECONDS);
  if (limited) {
    return NextResponse.json(
      { error: 'Too many requests. Try again shortly.' },
      { status: 429 }
    );
  }

  const params = req.nextUrl.searchParams;
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));

  if (
    !params.get('lat') ||
    !params.get('lng') ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return NextResponse.json({ error: 'Invalid lat or lng.' }, { status: 400 });
  }

  const geohash = encodeGeohash(lat, lng, 5);
  const cacheKey = `geo:rev:${geohash}`;

  const cached = await cacheGet<ReversePlace | null>(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { 'Cache-Control': 'public, max-age=600', 'X-Cache': 'HIT', 'X-Geohash': geohash },
    });
  }

  try {
    const query = new URLSearchParams({
      format: 'jsonv2',
      lat: lat.toFixed(4),
      lon: lng.toFixed(4),
      zoom: '12',
      addressdetails: '1',
    });

    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json({ name: 'Pinned location', subtitle: '' });
    }

    const data = (await res.json()) as NominatimReverse;
    const place = summarize(data) ?? { name: 'Open waters or remote area', subtitle: '' };

    await cacheSet(cacheKey, place, CACHE_TTL_SECONDS);
    return NextResponse.json(place, {
      headers: { 'Cache-Control': 'public, max-age=600', 'X-Cache': 'MISS', 'X-Geohash': geohash },
    });
  } catch {
    return NextResponse.json({ name: 'Pinned location', subtitle: '' });
  }
}
