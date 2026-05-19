export function fmt(value: string | number | undefined, fallback = 'N/A'): string {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value);
}

export function fmtDate(dateStr: string | undefined): string {
  if (!dateStr) return 'N/A';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return dateStr;
  }
}

export function fmtPct(decimal: number): string {
  return `${(decimal * 100).toFixed(1)}%`;
}

export function fmtRecord(wins: number, losses: number): string {
  return `${wins}-${losses}`;
}
