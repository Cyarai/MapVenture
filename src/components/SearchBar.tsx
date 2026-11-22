'use client';

import { useState, useCallback, type KeyboardEvent, type ChangeEvent } from 'react';
import type { City } from '@/lib/types';

interface Props {
  onSearch: (query: string) => Promise<void>;
  onSelect: (lng: number, lat: number) => void;
  cities: City[];
}

export default function SearchBar({ onSearch, onSelect, cities }: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      await onSearch(q);
    } finally {
      setLoading(false);
    }
  }, [query, loading, onSearch]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleSearch();
    },
    [handleSearch]
  );

  const handleSelect = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      const idx = parseInt(e.target.value, 10);
      if (!isNaN(idx) && cities[idx]) {
        const city = cities[idx];
        setQuery(city.name);
        onSelect(city.lng, city.lat);
        e.target.value = '';
      }
    },
    [cities, onSelect]
  );

  return (
    <div className="bar">
      <div className="search-input-wrap">
        <span className="search-icon-prefix" aria-hidden="true">🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search city, landmark, or any place on Earth…"
          aria-label="Search destination"
          list="city-suggestions"
        />
      </div>

      <datalist id="city-suggestions">
        {cities.map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>

      <button className="pri" onClick={handleSearch} disabled={loading}>
        {loading ? 'Searching…' : 'Explore'}
      </button>

      <select
        onChange={handleSelect}
        defaultValue=""
        aria-label="Choose a destination"
      >
        <option value="">Popular destinations…</option>
        {cities.map((c, i) => (
          <option key={c.name} value={i}>
            {c.name}, {c.country}
          </option>
        ))}
      </select>
    </div>
  );
}
