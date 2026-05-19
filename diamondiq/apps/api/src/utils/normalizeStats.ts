export function parseAverage(value: unknown): number {
  if (value === undefined || value === null || value === '') return 0;
  const str = String(value).replace(/^\./, '0.');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

export function parseNumber(value: unknown): number {
  if (value === undefined || value === null || value === '') return 0;
  const num = Number(value);
  return isNaN(num) ? 0 : num;
}

// Converts "6.1" → 6.333 (1 out = 1/3 inning)
export function parseInnings(value: unknown): number {
  if (value === undefined || value === null || value === '') return 0;
  const str = String(value);
  const parts = str.split('.');
  const full = parseInt(parts[0] ?? '0', 10) || 0;
  const partial = parseInt(parts[1] ?? '0', 10) || 0;
  return full + partial / 3;
}

export function safeString(value: unknown, fallback = 'N/A'): string {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value);
}

export function formatAvgString(value: unknown): string {
  if (value === undefined || value === null || value === '') return '.000';
  const str = String(value);
  if (str === '0' || str === '0.0') return '.000';
  // MLB API sometimes returns ".123", sometimes "0.123"
  if (str.startsWith('0.')) return str.slice(1); // "0.305" → ".305"
  return str;
}
