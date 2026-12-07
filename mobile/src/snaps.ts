import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { MAX_SNAPS } from './config';
import type { Snap } from './types';

const STORAGE_KEY = 'mapventure_snaps_v1';
const MAX_EDGE = 1280;

function snapsDirectory(): Directory {
  const dir = new Directory(Paths.document, 'snaps');
  if (!dir.exists) dir.create({ idempotent: true });
  return dir;
}

export function snapPhotoUri(snap: Pick<Snap, 'photoFile'>): string {
  return new File(snapsDirectory(), snap.photoFile).uri;
}

function isSnap(value: unknown): value is Snap {
  const s = value as Snap;
  return (
    !!s &&
    typeof s.id === 'string' &&
    typeof s.photoFile === 'string' &&
    !s.photoFile.includes('/') &&
    typeof s.timestamp === 'number'
  );
}

export async function loadSnaps(): Promise<Snap[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isSnap) : [];
  } catch {
    return [];
  }
}

function deletePhoto(file: string) {
  try {
    const f = new File(snapsDirectory(), file);
    if (f.exists) f.delete();
  } catch {
    /* already gone */
  }
}

/** Saves the list (newest first) and removes photo files that are no longer referenced. */
export async function saveSnaps(next: Snap[], previous: Snap[]): Promise<Snap[]> {
  const kept = next.slice(0, MAX_SNAPS);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  const keep = new Set(kept.map((s) => s.photoFile));
  previous.forEach((s) => {
    if (!keep.has(s.photoFile)) deletePhoto(s.photoFile);
  });
  return kept;
}

/** Shrinks the picked photo and copies it into the app's private folder. */
export async function storePhoto(sourceUri: string, width: number, height: number): Promise<string> {
  const resize = width >= height ? { width: Math.min(width, MAX_EDGE) } : { height: Math.min(height, MAX_EDGE) };
  const result = await manipulateAsync(sourceUri, [{ resize }], {
    compress: 0.8,
    format: SaveFormat.JPEG,
  });
  const name = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`;
  new File(result.uri).copy(new File(snapsDirectory(), name));
  return name;
}

export function discardPhoto(file: string) {
  deletePhoto(file);
}

export function timeAgo(ts: number): string {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
}

/** Reads a GPS position from photo metadata when the photo carries one. */
export function exifPosition(exif: Record<string, unknown> | null | undefined): { lat: number; lng: number } | null {
  if (!exif) return null;
  const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN);
  let lat = num(exif.GPSLatitude);
  let lng = num(exif.GPSLongitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (String(exif.GPSLatitudeRef).toUpperCase() === 'S') lat = -Math.abs(lat);
  if (String(exif.GPSLongitudeRef).toUpperCase() === 'W') lng = -Math.abs(lng);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}
