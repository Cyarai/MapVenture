-- Mapventure Phase 4: PostgreSQL + PostGIS Spatial Schema
-- Compatible with any PostgreSQL 15+ / Supabase free-tier database.

CREATE EXTENSION IF NOT EXISTS postgis;

-- Cached nearby place guides keyed by 5-char geohash (~4.9 km precision)
CREATE TABLE IF NOT EXISTS places_cache (
  geohash TEXT NOT NULL,
  radius_m INTEGER NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (geohash, radius_m)
);

CREATE INDEX IF NOT EXISTS places_cache_location_gix
  ON places_cache
  USING GIST (location);

-- Individual places indexed spatially for ST_DWithin radius queries
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('landmark', 'eat', 'thing')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS places_location_gix
  ON places
  USING GIST (location);

-- Spatial query helper using PostGIS ST_DWithin
CREATE OR REPLACE FUNCTION nearby_places(
  query_lat DOUBLE PRECISION,
  query_lng DOUBLE PRECISION,
  radius_m INTEGER DEFAULT 2000
)
RETURNS TABLE (
  id TEXT,
  category TEXT,
  name TEXT,
  description TEXT,
  photo_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  distance_m DOUBLE PRECISION
)
LANGUAGE SQL
STABLE
AS $$
  SELECT
    p.id,
    p.category,
    p.name,
    p.description,
    p.photo_url,
    p.lat,
    p.lng,
    ST_Distance(
      p.location,
      ST_SetSRID(ST_MakePoint(query_lng, query_lat), 4326)::geography
    ) AS distance_m
  FROM places p
  WHERE ST_DWithin(
    p.location,
    ST_SetSRID(ST_MakePoint(query_lng, query_lat), 4326)::geography,
    radius_m
  )
  ORDER BY distance_m ASC;
$$;
