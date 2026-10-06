export function fmt(value: string | number | undefined | null, fallback = 'N/A'): string {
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

/** "Sep 25" — for dense tables. Dates arrive as YYYY-MM-DD. */
export function fmtDateShort(dateStr: string | undefined): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  } catch {
    return dateStr;
  }
}

/** "Tue, Oct 6" — scoreboard headers. */
export function fmtDateLong(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** Local kickoff time from an ISO timestamp: "7:05 PM". */
export function fmtTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function fmtPct(decimal: number): string {
  return `${(decimal * 100).toFixed(1)}%`;
}

export function fmtRecord(wins: number, losses: number): string {
  return `${wins}-${losses}`;
}

/** ".312" style rate stat from a number. */
export function fmtRate(v: number, digits = 3): string {
  return v.toFixed(digits).replace(/^0\./, '.').replace(/^-0\./, '-.');
}

/** "+12" / "−4" / "0" */
export function fmtSigned(v: number, digits = 0): string {
  const rounded = Number(v.toFixed(digits));
  if (rounded > 0) return `+${rounded.toFixed(digits)}`;
  if (rounded < 0) return `−${Math.abs(rounded).toFixed(digits)}`;
  return (0).toFixed(digits);
}

/** Adds a date offset (days) to a YYYY-MM-DD string. */
export function shiftDate(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Today in the league's time zone, YYYY-MM-DD. */
export function todayEastern(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export function ordinal(n: number | string): string {
  const v = typeof n === 'string' ? parseInt(n, 10) : n;
  if (Number.isNaN(v)) return String(n);
  const s = ['th', 'st', 'nd', 'rd'];
  const k = v % 100;
  return `${v}${s[(k - 20) % 10] ?? s[k] ?? s[0]}`;
}
