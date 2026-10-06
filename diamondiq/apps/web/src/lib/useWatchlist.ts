import { useState, useEffect, useCallback } from 'react';

export interface WatchlistPlayer {
    playerId: number;
    name: string;
    team: string;
    teamId?: number;
    position: string;
}

const STORAGE_KEY = 'Evolytics_watchlist';
const EVENT = 'evolytics:watchlist';

const LEGACY_KEY = 'Basevolytics_watchlist';

function load(): WatchlistPlayer[] {
    try {
        // Carry over lists saved under the old product name.
        const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY) ?? '[]';
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

function save(players: WatchlistPlayer[]) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
    } catch {
        // Private mode or quota: the in-memory list still works for this session.
    }
    window.dispatchEvent(new Event(EVENT));
}

/** Watchlist stored per browser. Every mounted hook stays in sync. */
export function useWatchlist() {
    const [watchlist, setWatchlist] = useState<WatchlistPlayer[]>(load);

    useEffect(() => {
        const sync = () => setWatchlist(load());
        window.addEventListener(EVENT, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(EVENT, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    const toggle = useCallback((player: WatchlistPlayer) => {
        const current = load();
        const next = current.some((p) => p.playerId === player.playerId)
            ? current.filter((p) => p.playerId !== player.playerId)
            : [...current, player];
        save(next);
        setWatchlist(next);
    }, []);

    const isWatched = useCallback((playerId: number): boolean =>
        watchlist.some((p) => p.playerId === playerId), [watchlist]);

    return { watchlist, toggle, isWatched };
}
