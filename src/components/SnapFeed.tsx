'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { City, Snap } from '@/lib/types';

const STORAGE_KEY = 'mapventure_snaps';
const MAX_SNAPS = 30;

/* ── Storage helpers ── */
function loadSnaps(): Snap[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSnaps(snaps: Snap[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snaps.slice(0, MAX_SNAPS)));
  } catch {
    /* storage full – silently ignore */
  }
}

/* ── Image compression ── */
async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/* ── Time formatting ── */
function timeAgo(ts: number): string {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
}

/* ── Component ── */
interface Props {
  currentCity?: City;
}

export default function SnapFeed({ currentCity }: Props) {
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [showShare, setShowShare] = useState(false);
  const [viewing, setViewing] = useState<Snap | null>(null);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [selectedPlace, setSelectedPlace] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);
  const shareRef = useRef<HTMLDialogElement>(null);
  const viewRef = useRef<HTMLDialogElement>(null);

  /* Load snaps from localStorage after hydration */
  useEffect(() => {
    setSnaps(loadSnaps());
  }, []);

  /* Dialog open/close */
  useEffect(() => {
    if (showShare) shareRef.current?.showModal();
    else shareRef.current?.close();
  }, [showShare]);

  useEffect(() => {
    if (viewing) viewRef.current?.showModal();
    else viewRef.current?.close();
  }, [viewing]);

  /* Handle file pick */
  const handleFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const dataUrl = await compressImage(file);
        setPreview(dataUrl);
        setCaption('');
        setSelectedPlace(
          currentCity?.landmarks[0]?.name || currentCity?.name || ''
        );
        setShowShare(true);
      } catch {
        /* ignore unreadable file */
      }
    },
    [currentCity]
  );

  /* Share snap */
  const handleShare = useCallback(() => {
    if (!preview || !currentCity) return;
    const snap: Snap = {
      id: Date.now().toString(36),
      cityName: currentCity.name,
      placeName: selectedPlace,
      caption: caption.trim().slice(0, 140),
      timestamp: Date.now(),
      dataUrl: preview,
    };
    const updated = [snap, ...snaps];
    setSnaps(updated);
    saveSnaps(updated);
    setShowShare(false);
  }, [preview, currentCity, selectedPlace, caption, snaps]);

  /* Delete snap */
  const handleDelete = useCallback(
    (snap: Snap) => {
      const updated = snaps.filter((s) => s.id !== snap.id);
      setSnaps(updated);
      saveSnaps(updated);
      setViewing(null);
    },
    [snaps]
  );

  /* Derived */
  const citySnaps = currentCity
    ? snaps.filter((s) => s.cityName === currentCity.name)
    : [];

  const places = currentCity
    ? [
        ...currentCity.landmarks.map((l) => l.name),
        `${currentCity.name} (somewhere nearby)`,
      ]
    : [];

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>, closeFn: () => void) => {
      const dialog = e.currentTarget;
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isInside =
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width;
      if (!isInside) closeFn();
    },
    []
  );

  return (
    <>
      {/* Per-city snap section */}
      {currentCity && (
        <div className="snap-section">
          <button
            className="pri snap-btn"
            onClick={() => fileRef.current?.click()}
          >
            📸 I&apos;ve been here – add a snap
          </button>
          <p className="hint">
            {citySnaps.length
              ? `${citySnaps.length} snap${citySnaps.length > 1 ? 's' : ''} here so far`
              : 'Be the first to snap this place'}
          </p>
          {citySnaps.length > 0 && (
            <div className="strip">
              {citySnaps.map((s) => (
                <button
                  key={s.id}
                  className="sn"
                  onClick={() => setViewing(s)}
                >
                  <img
                    src={s.dataUrl}
                    alt={`Snap at ${s.placeName}`}
                    loading="lazy"
                  />
                  <b>{s.placeName}</b>
                  {timeAgo(s.timestamp)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Global My Day feed */}
      {snaps.length > 0 && (
        <div className="myday-section">
          <h3 className="dh">📸 My Day – recent snaps</h3>
          <div className="strip">
            {snaps.slice(0, 12).map((s) => (
              <button
                key={s.id}
                className="sn"
                onClick={() => setViewing(s)}
              >
                <img
                  src={s.dataUrl}
                  alt={`Snap at ${s.placeName}`}
                  loading="lazy"
                />
                <b>{s.placeName}</b>
                {s.cityName} · {timeAgo(s.timestamp)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFile}
      />

      {/* Share dialog */}
      <dialog
        ref={shareRef}
        {...({ closedby: 'any' } as any)}
        onClick={(e) => handleBackdropClick(e, () => setShowShare(false))}
        onClose={() => setShowShare(false)}
        aria-labelledby="share-snap-title"
      >
        <h3 id="share-snap-title" style={{ margin: '0 0 12px', fontWeight: 700 }}>
          📸 Share a Snap
        </h3>
        {preview && (
          <img src={preview} alt="Preview" className="dialog-preview" />
        )}
        <label>
          Tag a place
          <select
            value={selectedPlace}
            onChange={(e) => setSelectedPlace(e.target.value)}
          >
            {places.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Caption
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={140}
            placeholder="What made this spot special?…"
          />
        </label>
        <p className="hint">
          This snap stays on this device for now. Friend sharing comes in a
          future update!
        </p>
        <div className="row">
          <button onClick={() => setShowShare(false)}>Cancel</button>
          <button className="pri" onClick={handleShare}>
            Share Snap
          </button>
        </div>
      </dialog>

      {/* View dialog */}
      <dialog
        ref={viewRef}
        {...({ closedby: 'any' } as any)}
        onClick={(e) => handleBackdropClick(e, () => setViewing(null))}
        onClose={() => setViewing(null)}
        aria-label="View photo snap"
      >
        {viewing && (
          <>
            <img
              src={viewing.dataUrl}
              alt={viewing.placeName}
              className="dialog-preview"
            />
            <p className="hint">
              {viewing.placeName} · {timeAgo(viewing.timestamp)}
              {viewing.caption ? ` – ${viewing.caption}` : ''}
            </p>
            <div className="row">
              <button onClick={() => handleDelete(viewing)}>Delete</button>
              <button className="pri" onClick={() => setViewing(null)}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}

