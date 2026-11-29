'use client';

import { useState, useCallback, type KeyboardEvent } from 'react';
import type { City } from '@/lib/types';
import { SearchIcon } from './icons';

interface Props {
  onSearch: (query: string) => Promise<void>;
  cities: City[];
}

export default function SearchBar({ onSearch, cities }: Props) {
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

  return (
    <div className="search">
      <label className="sr-only" htmlFor="place-search">
        Search destination
      </label>
      <span className="search-icon">
        <SearchIcon />
      </span>
      <input
        id="place-search"
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search any place on Earth"
        list="city-suggestions"
        autoComplete="off"
      />
      <datalist id="city-suggestions">
        {cities.map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>
      <button className="pri search-go" onClick={handleSearch} disabled={loading}>
        {loading ? 'Searching…' : 'Explore'}
      </button>
    </div>
  );
}
