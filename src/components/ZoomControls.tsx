'use client';

import type { RefObject } from 'react';
import type { MapViewHandle } from './MapView';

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
    <div className="zoom-controls">
      <button
        className="zoom-btn"
        onClick={() => mapHandle.current?.zoomIn()}
        aria-label="Zoom in"
        title="Zoom in"
      >
        ＋
      </button>
      <button
        className="zoom-btn"
        onClick={() => mapHandle.current?.zoomOut()}
        aria-label="Zoom out"
        title="Zoom out"
      >
        −
      </button>
      <button
        onClick={onToggleStyle}
        aria-label={isSatellite ? 'Switch to Street map view' : 'Switch to Satellite view'}
        title="Toggle Map / Satellite style"
      >
        {isSatellite ? '🗺️ Street Map' : '🛰️ Satellite'}
      </button>
      <button onClick={onClear} title="Reset camera to world view">
        ↺ Reset View
      </button>
    </div>
  );
}
