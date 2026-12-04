'use client';

import type { RefObject } from 'react';
import type { MapViewHandle } from './MapView';
import {
  CompassIcon,
  LocateIcon,
  MapLayerIcon,
  MinusIcon,
  PlusIcon,
  ResetIcon,
  SatelliteIcon,
} from './icons';

interface Props {
  mapHandle: RefObject<MapViewHandle | null>;
  onClear: () => void;
  onLocateMe: () => void;
  isLocating: boolean;
  hasPin: boolean;
  isSatellite: boolean;
  onToggleStyle: () => void;
  bearing: number;
}

export default function ZoomControls({
  mapHandle,
  onClear,
  onLocateMe,
  isLocating,
  hasPin,
  isSatellite,
  onToggleStyle,
  bearing,
}: Props) {
  const isRotated = Math.abs(bearing) > 2;

  return (
    <div className="map-tools" aria-label="Map controls">
      <div className="seg" role="group" aria-label="Map layer">
        <button
          type="button"
          aria-pressed={!isSatellite}
          onClick={() => isSatellite && onToggleStyle()}
          title="Street map view"
        >
          <MapLayerIcon />
          <span>Map</span>
        </button>
        <button
          type="button"
          aria-pressed={isSatellite}
          onClick={() => !isSatellite && onToggleStyle()}
          title="Satellite imagery view"
        >
          <SatelliteIcon />
          <span>Satellite</span>
        </button>
      </div>

      <div className="zoom-stack">
        <button
          type="button"
          onClick={onLocateMe}
          disabled={isLocating}
          aria-label="Center on my location"
          title="Center on my location"
          className={isLocating ? 'is-busy' : undefined}
        >
          <LocateIcon />
        </button>
        <button
          type="button"
          onClick={() => mapHandle.current?.zoomIn()}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <PlusIcon />
        </button>
        <button
          type="button"
          onClick={() => mapHandle.current?.zoomOut()}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <MinusIcon />
        </button>
        {isRotated && (
          <button
            type="button"
            onClick={() => mapHandle.current?.resetNorth()}
            aria-label="Reset map north"
            title="Reset compass to north"
          >
            <span
              className="compass-spin"
              style={{ transform: `rotate(${-bearing}deg)` }}
            >
              <CompassIcon />
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onClear}
          aria-label="Reset to world view"
          title={hasPin ? 'Clear pin & reset view' : 'Reset to world view'}
        >
          <ResetIcon />
        </button>
      </div>
    </div>
  );
}
