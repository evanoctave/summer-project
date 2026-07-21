import { useState, useEffect } from 'react';

export interface WatchlistPlayer {
    playerId: number;
    name: string;
    team: string;
    position: string;
}

const STORAGE_KEY = 'evoanalytics_watchlist';

function load(): WatchlistPlayer[] {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    } catch {
        return [];
    }
}

function save(players: WatchlistPlayer[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
}

export function useWatchlist() {
    const [watchlist, setWatchlist] = useState<WatchlistPlayer[]>(load);

    useEffect(() => {
        save(watchlist);
    }, [watchlist]);

    function toggle(player: WatchlistPlayer) {
        setWatchlist((prev) =>
        prev.some((p) => p.playerId === player.playerId) ? prev.filter((p) => p.playerId !== player.playerId) : [...prev, player]
        );
    }

    function isWatched(playerId: number): boolean {
        return watchlist.some((p) => p.playerId === playerId);
    }

    return { watchlist, toggle, isWatched };
}