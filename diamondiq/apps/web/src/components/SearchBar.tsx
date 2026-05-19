import { useState, useEffect, useRef, useCallback } from 'react';
import { PlayerSearchResult } from '../lib/types';
import * as api from '../lib/api';
import PlayerCard from './PlayerCard';

interface Props {
  onPlayerSelect: (player: PlayerSearchResult) => void;
  selectedPlayerId?: number;
  placeholder?: string;
  compact?: boolean;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchBar({ onPlayerSelect, selectedPlayerId, placeholder, compact }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    api.searchPlayers(debouncedQuery)
      .then((data) => {
        if (!cancelled) {
          setResults(data.results);
          setIsOpen(true);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = useCallback((player: PlayerSearchResult) => {
    setQuery(player.fullName);
    setIsOpen(false);
    onPlayerSelect(player);
  }, [onPlayerSelect]);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 0z" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder={placeholder ?? 'Search MLB players...'}
          className={`w-full bg-surface-700 border border-surface-border rounded-lg pl-9 pr-4 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-accent-blue focus:border-accent-blue transition-colors ${
            compact ? 'py-2 text-sm' : 'py-3'
          }`}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-surface-border border-t-accent-blue rounded-full animate-spin" />
        )}
      </div>

      {error && (
        <p className="mt-1 text-xs text-red-400 px-1">{error}</p>
      )}

      {isOpen && results.length > 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-surface-700 border border-surface-border rounded-lg shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
          {results.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              onClick={handleSelect}
              selected={p.id === selectedPlayerId}
            />
          ))}
        </div>
      )}

      {isOpen && !isLoading && results.length === 0 && debouncedQuery.length >= 2 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-surface-700 border border-surface-border rounded-lg shadow-2xl p-4 text-sm text-gray-500">
          No players found for "{debouncedQuery}"
        </div>
      )}
    </div>
  );
}
