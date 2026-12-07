'use client';

import { useEffect } from 'react';
import type { Snap } from '@/lib/types';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  PauseIcon,
  PlayIcon,
} from './icons';

const STEP_MS = 5000;

interface Props {
  snaps: Snap[];
  index: number;
  playing: boolean;
  onStep: (index: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onTogglePlay: () => void;
  onExit: () => void;
}

function formatWhen(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TripReplay({
  snaps,
  index,
  playing,
  onStep,
  onPlayingChange,
  onTogglePlay,
  onExit,
}: Props) {
  const snap = snaps[index];
  const last = snaps.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index < last) onStep(index + 1);
      else onPlayingChange(false);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, last, onStep, onPlayingChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') onExit();
      else if (e.key === 'ArrowRight' && index < last) onStep(index + 1);
      else if (e.key === 'ArrowLeft' && index > 0) onStep(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, last, onStep, onExit]);

  if (!snap) return null;

  return (
    <>
      <div className="replay-chip">
        <div>
          <span className="replay-kicker">Replay</span>
          <strong>My Day</strong>
        </div>
        <button type="button" onClick={onExit} aria-label="Exit replay">
          <CloseIcon />
        </button>
      </div>

      <section className="replay-card" aria-label="Trip replay">
        <img
          key={snap.id}
          className="replay-photo"
          src={snap.dataUrl}
          alt={`Snap at ${snap.placeName}`}
        />
        <div className="replay-body">
          <div className="replay-progress">
            {snaps.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className="replay-seg"
                data-state={i < index ? 'done' : i === index ? 'now' : 'todo'}
                onClick={() => onStep(i)}
                aria-label={`Go to snap ${i + 1} of ${snaps.length}`}
                aria-current={i === index}
              />
            ))}
          </div>
          <div className="replay-row">
            <div className="replay-text" aria-live="polite">
              <span className="replay-kicker">
                Snap {index + 1} of {snaps.length} · {formatWhen(snap.timestamp)}
              </span>
              <h2>{snap.placeName}</h2>
              {snap.caption && <p>{snap.caption}</p>}
            </div>
            <div className="replay-controls">
              <button
                type="button"
                onClick={() => onStep(index - 1)}
                disabled={index === 0}
                aria-label="Previous snap"
              >
                <ChevronLeftIcon />
              </button>
              <button
                type="button"
                className="replay-play"
                onClick={onTogglePlay}
                aria-label={playing ? 'Pause replay' : index === last ? 'Replay from start' : 'Play replay'}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button
                type="button"
                onClick={() => onStep(index + 1)}
                disabled={index === last}
                aria-label="Next snap"
              >
                <ChevronRightIcon />
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
