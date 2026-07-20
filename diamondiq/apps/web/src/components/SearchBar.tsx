import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import { Search } from 'lucide-react';
import { PlayerSearchResult } from '../lib/types';
import * as api from '../lib/api';
import PlayerCard from './PlayerCard';

interface Props {
  onPlayerSelect: (player: PlayerSearchResult) => void;
  selectedPlayerId?: number;
  placeholder?: string;
  compact?: boolean;
  inputRef?: RefObject<HTMLInputElement>;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchBar({
  onPlayerSelect,
  selectedPlayerId,
  placeholder,
  compact,
  inputRef: externalRef,
}: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? internalRef;
  // Picking a player writes their name into the input, which would otherwise
  // re-run the search and pop the dropdown straight back open.
  const justSelected = useRef(false);
  const debouncedQuery = useDebounce(query, 320);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    if (justSelected.current) {
      justSelected.current = false;
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    api.searchPlayers(debouncedQuery)
      .then((data) => {
        if (!cancelled) { setResults(data.results); setIsOpen(true); }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQuery]);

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
    justSelected.current = true;
    setQuery(player.fullName);
    setIsOpen(false);
    onPlayerSelect(player);
  }, [onPlayerSelect]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    justSelected.current = false;
    setQuery(e.target.value);
  }, []);

  const height = compact ? 'h-10 text-sm px-4' : 'h-14 text-base px-5 sm:h-[54px]';
  const iconSize = compact ? 'w-4 h-4 left-3' : 'w-5 h-5 left-4 sm:left-5';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className={`absolute top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none ${iconSize}`} strokeWidth={2} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInput}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder={placeholder ?? 'Search MLB players...'}
          aria-label="Search MLB players"
          className={`input-base ${height} ${compact ? 'pl-9' : 'pl-11 sm:pl-12'} pr-4 font-medium`}
        />
        {isLoading && (
          <div className={`absolute top-1/2 -translate-y-1/2 right-4 w-4 h-4 border-2 border-border-strong border-t-accent rounded-full animate-spin`} />
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-cold-DEFAULT px-1">{error}</p>
      )}

      {isOpen && results.length > 0 && (
        <div className="absolute z-50 top-full mt-2 w-full bg-white border border-border rounded-2xl shadow-dropdown overflow-hidden max-h-72 overflow-y-auto">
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
        <div className="absolute z-50 top-full mt-2 w-full bg-white border border-border rounded-2xl shadow-dropdown p-4 text-sm text-ink-muted">
          No players found for &ldquo;{debouncedQuery}&rdquo;
        </div>
      )}
    </div>
  );
}
