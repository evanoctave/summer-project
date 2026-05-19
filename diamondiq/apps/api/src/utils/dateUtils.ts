export function sortLogsByDateDesc<T extends { date: string }>(logs: T[]): T[] {
  return [...logs].sort((a, b) => {
    const tA = new Date(a.date).getTime();
    const tB = new Date(b.date).getTime();
    return tB - tA;
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr || dateStr === 'Unknown') return dateStr;
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return dateStr;
  }
}

export function getCurrentSeason(): string {
  return new Date().getFullYear().toString();
}
