'use client';

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type { City } from '@/lib/types';
import { CloseIcon, PinIcon, SearchIcon } from './icons';

interface Props {
  onSearch: (query: string) => Promise<void>;
  onSelectCity: (city: City) => void;
  cities: City[];
}

export default function SearchBar({ onSearch, onSelectCity, cities }: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();
  const qLower = trimmed.toLowerCase();
  const matchingCities = trimmed
    ? cities.filter(
        (c) =>
          c.name.toLowerCase().includes(qLower) ||
          c.country.toLowerCase().includes(qLower)
      )
    : cities.slice(0, 5);

  const showWorldwideOption =
    trimmed.length >= 2 &&
    !matchingCities.some((c) => c.name.toLowerCase() === qLower);

  const totalOptions = matchingCities.length + (showWorldwideOption ? 1 : 0);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const runSearch = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || loading) return;
      setOpen(false);
      setActiveIndex(-1);
      setLoading(true);
      try {
        await onSearch(q);
      } finally {
        setLoading(false);
      }
    },
    [loading, onSearch]
  );

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < matchingCities.length) {
        const picked = matchingCities[activeIndex];
        setQuery(picked.name);
        setOpen(false);
        setActiveIndex(-1);
        onSelectCity(picked);
        return;
      }
      runSearch(query);
    },
    [activeIndex, matchingCities, onSelectCity, query, runSearch]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setActiveIndex(-1);
        return;
      }
      if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        setOpen(true);
        return;
      }
      if (!open || totalOptions === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % totalOptions);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
      }
    },
    [open, totalOptions]
  );

  const handleClear = useCallback(() => {
    setQuery('');
    setActiveIndex(-1);
    inputRef.current?.focus();
  }, []);

  return (
    <div ref={wrapRef} className="search-wrap">
      <form className="search" onSubmit={handleSubmit} role="search">
        <label className="sr-only" htmlFor="place-search">
          Search destination
        </label>
        <span className="search-icon">
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          id="place-search"
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search city, landmark, or island…"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && totalOptions > 0}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
        />
        {query && !loading && (
          <button
            type="button"
            className="search-clear"
            onClick={handleClear}
            aria-label="Clear search"
            title="Clear search"
          >
            <CloseIcon />
          </button>
        )}
        <button
          type="submit"
          className="pri search-go"
          disabled={loading || !trimmed}
        >
          {loading ? 'Finding…' : 'Explore'}
        </button>
      </form>

      {open && totalOptions > 0 && (
        <ul
          id="search-suggestions"
          className="search-menu"
          role="listbox"
          aria-label="Destination suggestions"
        >
          {matchingCities.map((city, idx) => (
            <li key={city.name} role="option" aria-selected={activeIndex === idx}>
              <button
                type="button"
                className="search-opt"
                data-active={activeIndex === idx}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery(city.name);
                  setOpen(false);
                  setActiveIndex(-1);
                  onSelectCity(city);
                }}
              >
                <PinIcon />
                <span className="search-opt-text">
                  <strong>{city.name}</strong>
                  <small>{city.country}</small>
                </span>
              </button>
            </li>
          ))}
          {showWorldwideOption && (
            <li
              role="option"
              aria-selected={activeIndex === matchingCities.length}
            >
              <button
                type="button"
                className="search-opt search-opt-global"
                data-active={activeIndex === matchingCities.length}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runSearch(trimmed)}
              >
                <SearchIcon />
                <span className="search-opt-text">
                  <strong>Search “{trimmed}” worldwide</strong>
                  <small>Find any place via OpenStreetMap</small>
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
