import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import { Search, X } from 'lucide-react';
import type { PlayerSearchResult } from '../lib/types';
import * as api from '../lib/api';
import PlayerCard from './PlayerCard';
import BallBatBaseLoader from './BallBatBaseLoader';

interface Props {
  onPlayerSelect: (player: PlayerSearchResult) => void;
  selectedPlayerId?: number;
  placeholder?: string;
  compact?: boolean;
  inputRef?: RefObject<HTMLInputElement>;
  /** Pre-fill the box (e.g. when a player arrives via the URL). */
  initialQuery?: string;
  autoFocus?: boolean;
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
  initialQuery,
  autoFocus,
}: Props) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? internalRef;
  // Picking a player writes their name into the input, which would otherwise
  // re-run the search and pop the dropdown straight back open.
  const justSelected = useRef(!!initialQuery);
  const debouncedQuery = useDebounce(query, 280);

  useEffect(() => {
    if (initialQuery !== undefined && initialQuery !== query) {
      justSelected.current = true;
      setQuery(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    if (justSelected.current) {
      justSelected.current = false;
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    api.searchPlayers(debouncedQuery.trim(), controller.signal)
      .then((data) => {
        setResults(data.results);
        setIsOpen(true);
        setHighlight(-1);
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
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

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) {
      if (e.key === 'Escape') setIsOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? results.length - 1 : h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(results[highlight >= 0 ? highlight : 0]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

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
          onKeyDown={handleKey}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder={placeholder ?? 'Search MLB players...'}
          aria-label="Search MLB players"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          role="combobox"
          autoFocus={autoFocus}
          autoComplete="off"
          className={`input-base ${height} ${compact ? 'pl-9' : 'pl-11 sm:pl-12'} pr-10 font-medium`}
        />
        {isLoading ? (
          <div className="absolute top-1/2 -translate-y-1/2 right-3.5 text-accent animate-scale-in" aria-live="polite">
            <BallBatBaseLoader size={compact ? 18 : 22} label="Searching players" />
          </div>
        ) : query.length > 0 && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute top-1/2 -translate-y-1/2 right-3 p-1 rounded-full text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-cold-DEFAULT px-1">{error}</p>
      )}

      {isOpen && results.length > 0 && (
        <div role="listbox" className="absolute z-50 top-full mt-2 w-full bg-white border border-border rounded-2xl shadow-dropdown overflow-hidden max-h-96 overflow-y-auto animate-scale-in origin-top">
          {results.map((p, i) => (
            <PlayerCard
              key={p.id}
              player={p}
              onClick={handleSelect}
              selected={p.id === selectedPlayerId}
              highlighted={i === highlight}
            />
          ))}
        </div>
      )}

      {isOpen && !isLoading && results.length === 0 && debouncedQuery.length >= 2 && (
        <div className="absolute z-50 top-full mt-2 w-full bg-white border border-border rounded-2xl shadow-dropdown p-4 text-sm text-ink-muted animate-scale-in origin-top">
          No players found for &ldquo;{debouncedQuery}&rdquo;
        </div>
      )}
    </div>
  );
}
