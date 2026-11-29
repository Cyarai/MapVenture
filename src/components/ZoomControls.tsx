'use client';

import type { RefObject } from 'react';
import type { MapViewHandle } from './MapView';
import { PlusIcon, MinusIcon, ResetIcon } from './icons';

interface Props {
  mapHandle: RefObject<MapViewHandle | null>;
  onClear: () => void;
  isSatellite: boolean;
  onToggleStyle: () => void;
}

export default function ZoomControls({
  mapHandle,
  onClear,
  isSatellite,
  onToggleStyle,
}: Props) {
  return (
    <div className="map-tools">
      <div className="seg" role="group" aria-label="Map style">
        <button
          aria-pressed={!isSatellite}
          onClick={() => isSatellite && onToggleStyle()}
        >
          Map
        </button>
        <button
          aria-pressed={isSatellite}
          onClick={() => !isSatellite && onToggleStyle()}
        >
          Satellite
        </button>
      </div>
      <div className="zoom-stack">
        <button
          onClick={() => mapHandle.current?.zoomIn()}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <PlusIcon />
        </button>
        <button
          onClick={() => mapHandle.current?.zoomOut()}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <MinusIcon />
        </button>
        <button
          onClick={onClear}
          aria-label="Reset to world view"
          title="Reset to world view"
        >
          <ResetIcon />
        </button>
      </div>
    </div>
  );
}
