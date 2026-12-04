import { NextRequest, NextResponse } from 'next/server';
import { cacheGet, cacheSet } from '@/lib/server/cache';
import { readPlacesFromDb, writePlacesToDb } from '@/lib/server/db';
import { encodeGeohash } from '@/lib/server/geohash';
import { getNearbyPlaces, PLACES_FORMAT_VERSION } from '@/lib/server/places';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';
import type { NearbyPlaces } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_RADIUS = 2000;
const MIN_RADIUS = 500;
const MAX_RADIUS = 5000;
const CACHE_TTL_SECONDS = 6 * 60 * 60;
const RATE_LIMIT = 20;
const RATE_WINDOW_SECONDS = 60;

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const { limited } = await checkRateLimit('places', ip, RATE_LIMIT, RATE_WINDOW_SECONDS);
  if (limited) {
    return NextResponse.json(
      { error: 'Too many requests. Try again in a minute.' },
      { status: 429 }
    );
  }

  const params = req.nextUrl.searchParams;
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const radiusParam = Number(params.get('radius') ?? DEFAULT_RADIUS);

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

  const radius = Math.min(
    MAX_RADIUS,
    Math.max(MIN_RADIUS, Number.isFinite(radiusParam) ? Math.round(radiusParam) : DEFAULT_RADIUS)
  );
  const geohash = encodeGeohash(lat, lng, 5);
  const cacheKey = `places:v${PLACES_FORMAT_VERSION}:${geohash}:${radius}`;

  const hit = await cacheGet<NearbyPlaces>(cacheKey);
  if (hit && hit.v === PLACES_FORMAT_VERSION) {
    return NextResponse.json(hit, {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'X-Cache': 'HIT',
        'X-Geohash': geohash,
      },
    });
  }

  const dbHit = await readPlacesFromDb(geohash, radius);
  if (dbHit && dbHit.v === PLACES_FORMAT_VERSION) {
    await cacheSet(cacheKey, dbHit, CACHE_TTL_SECONDS);
    return NextResponse.json(dbHit, {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'X-Cache': 'DB-HIT',
        'X-Geohash': geohash,
      },
    });
  }

  try {
    const data = await getNearbyPlaces(
      Number(lat.toFixed(4)),
      Number(lng.toFixed(4)),
      radius
    );
    await Promise.all([
      cacheSet(cacheKey, data, CACHE_TTL_SECONDS),
      writePlacesToDb(geohash, lat, lng, radius, data),
    ]);
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'X-Cache': 'MISS',
        'X-Geohash': geohash,
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Place data is temporarily unavailable.' },
      { status: 502 }
    );
  }
}
