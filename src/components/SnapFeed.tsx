'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { City, Snap } from '@/lib/types';
import {
  compressImage,
  getDevicePosition,
  saveSnaps,
  timeAgo,
  type DevicePosition,
} from '@/lib/snaps';
import { CameraIcon, PlayIcon } from './icons';

interface Props {
  snaps: Snap[];
  onSnapsChange: (snaps: Snap[]) => void;
  viewing: Snap | null;
  onView: (snap: Snap | null) => void;
  onLocate: (snap: Snap) => void;
  currentCity?: City;
  pin: { lng: number; lat: number } | null;
  canReplay?: boolean;
  onReplay?: () => void;
}

type LocationChoice = 'device' | 'pin';

export default function SnapFeed({
  snaps,
  onSnapsChange,
  viewing,
  onView,
  onLocate,
  currentCity,
  pin,
  canReplay = false,
  onReplay,
}: Props) {
  const [showShare, setShowShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [device, setDevice] = useState<DevicePosition | null>(null);
  const [choice, setChoice] = useState<LocationChoice>('pin');
  const [error, setError] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);
  const shareRef = useRef<HTMLDialogElement>(null);
  const viewRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (showShare) shareRef.current?.showModal();
    else shareRef.current?.close();
  }, [showShare]);

  useEffect(() => {
    if (viewing) viewRef.current?.showModal();
    else viewRef.current?.close();
  }, [viewing]);

  const handleFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setBusy(true);
      try {
        const [dataUrl, position] = await Promise.all([
          compressImage(file),
          getDevicePosition(),
        ]);
        setPreview(dataUrl);
        setDevice(position);
        setChoice(position ? 'device' : 'pin');
        setCaption('');
        setPlaceName('');
        setError('');
        setShowShare(true);
      } catch {
        setError('That image could not be read. Try a different photo.');
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const coords =
    choice === 'device' && device
      ? { lat: device.lat, lng: device.lng }
      : pin
        ? { lat: pin.lat, lng: pin.lng }
        : null;

  const handleShare = useCallback(() => {
    if (!preview || !coords) return;
    const usingDevice = choice === 'device' && device;
    const snap: Snap = {
      id: Date.now().toString(36),
      cityName: !usingDevice && currentCity ? currentCity.name : '',
      placeName:
        placeName.trim() || (usingDevice ? 'My location' : 'Dropped pin'),
      caption: caption.trim().slice(0, 140),
      timestamp: Date.now(),
      dataUrl: preview,
      lat: coords.lat,
      lng: coords.lng,
      locationSource: usingDevice ? 'device' : 'pin',
    };
    const kept = saveSnaps([snap, ...snaps]);
    if (kept[0]?.id !== snap.id) {
      setError('Browser storage is full. Delete an older snap and try again.');
      return;
    }
    onSnapsChange(kept);
    setShowShare(false);
    onLocate(snap);
  }, [preview, coords, choice, device, currentCity, placeName, caption, snaps, onSnapsChange, onLocate]);

  const handleDelete = useCallback(
    (snap: Snap) => {
      onSnapsChange(saveSnaps(snaps.filter((s) => s.id !== snap.id)));
      onView(null);
    },
    [snaps, onSnapsChange, onView]
  );

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>, closeFn: () => void) => {
      const dialog = e.currentTarget;
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width;
      if (!inside) closeFn();
    },
    []
  );

  const citySnaps = currentCity
    ? snaps.filter((s) => s.cityName === currentCity.name)
    : [];

  const landmarkListId = 'snap-place-suggestions';

  return (
    <>
      <div className="dock">
        <div className="dock-row">
          <h3 className="dh">
            My Day
            <span className="dh-sub">
              {snaps.length
                ? `${snaps.length} snap${snaps.length > 1 ? 's' : ''} on your map`
                : 'Photos you take appear on the map'}
            </span>
          </h3>
          <div className="dock-actions">
            {canReplay && (
              <button className="replay-btn" onClick={onReplay}>
                <PlayIcon />
                Replay
              </button>
            )}
            <button
              className="pin-btn"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              <CameraIcon />
              {busy ? 'Locating…' : 'Snap'}
            </button>
          </div>
        </div>

        {currentCity && citySnaps.length > 0 && (
          <p className="hint">
            {citySnaps.length} snap{citySnaps.length > 1 ? 's' : ''} in{' '}
            {currentCity.name}
          </p>
        )}
        {error && !showShare && (
          <p className="hint hint-error" role="alert">
            {error}
          </p>
        )}

        {snaps.length > 0 && (
          <div className="strip">
            {snaps.slice(0, 12).map((s) => (
              <button
                key={s.id}
                className="sn"
                onClick={() => {
                  onView(s);
                }}
              >
                <img
                  src={s.dataUrl}
                  alt={`Snap at ${s.placeName}`}
                  loading="lazy"
                />
                <b>{s.placeName}</b>
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFile}
      />

      <dialog
        ref={shareRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => handleBackdropClick(e, () => setShowShare(false))}
        onClose={() => setShowShare(false)}
        aria-labelledby="share-snap-title"
      >
        <h3 id="share-snap-title" className="dialog-title">
          Add to your map
        </h3>
        {preview && (
          <img src={preview} alt="Preview of your photo" className="dialog-preview" />
        )}

        <label>
          Where was this taken?
          <select
            value={choice}
            onChange={(e) => setChoice(e.target.value as LocationChoice)}
          >
            {device && (
              <option value="device">
                My current location (±{Math.round(device.accuracy)} m)
              </option>
            )}
            {pin && (
              <option value="pin">
                {currentCity ? `Pinned place: ${currentCity.name}` : 'Dropped pin'}
              </option>
            )}
          </select>
        </label>

        <label>
          Place name (optional)
          <input
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            maxLength={60}
            list={landmarkListId}
            placeholder="Eiffel Tower, a quiet café…"
          />
          <datalist id={landmarkListId}>
            {currentCity?.landmarks.map((l) => (
              <option key={l.name} value={l.name} />
            ))}
          </datalist>
        </label>

        <label>
          Caption
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={140}
            placeholder="What made this spot special?"
          />
        </label>

        {!coords && (
          <p className="hint hint-error" role="alert">
            Location is unavailable. Allow location access, or drop a pin on the
            map first, then try again.
          </p>
        )}
        {error && (
          <p className="hint hint-error" role="alert">
            {error}
          </p>
        )}
        <p className="hint">
          Snaps are saved on this device only and are placed on the map at the
          location you choose.
        </p>
        <div className="row-actions">
          <button onClick={() => setShowShare(false)}>Cancel</button>
          <button className="pri" onClick={handleShare} disabled={!coords}>
            Save to map
          </button>
        </div>
      </dialog>

      <dialog
        ref={viewRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => handleBackdropClick(e, () => onView(null))}
        onClose={() => onView(null)}
        aria-label="Photo snap"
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
            <div className="row-actions">
              <button onClick={() => handleDelete(viewing)}>Delete</button>
              {viewing.lat !== undefined && viewing.lng !== undefined && (
                <button
                  onClick={() => {
                    onLocate(viewing);
                    onView(null);
                  }}
                >
                  Show on map
                </button>
              )}
              <button className="pri" onClick={() => onView(null)}>
                Close
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
