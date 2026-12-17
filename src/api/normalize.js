// The backend contract lives in Swagger. These helpers make the UI tolerant of
// small naming differences so one renamed field doesn't blank a whole screen.

const LIST_KEYS = ['data', 'records', 'items', 'entries', 'results', 'result', 'rows', 'content', 'buckets', 'series', 'timeseries', 'timeSeries'];

export function pickList(obj, depth = 0) {
  if (Array.isArray(obj)) return obj;
  if (!obj || typeof obj !== 'object' || depth > 3) return [];
  for (const k of LIST_KEYS) {
    if (obj[k] !== undefined) {
      const found = pickList(obj[k], depth + 1);
      if (found.length || Array.isArray(obj[k])) return found;
    }
  }
  return [];
}

export function pickNumber(obj, keys, depth = 0) {
  if (typeof obj === 'number' && Number.isFinite(obj)) return obj;
  if (typeof obj === 'string' && obj.trim() !== '' && !Number.isNaN(Number(obj))) return Number(obj);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || depth > 3) return null;
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
  }
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const r = pickNumber(v, keys, depth + 1);
      if (r != null) return r;
    }
  }
  return null;
}

export const first = (obj, keys) => {
  for (const k of keys) if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  return undefined;
};

// Accepts epoch seconds, epoch milliseconds or ISO strings.
export function toDate(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return new Date(v < 1e12 ? v * 1000 : v);
  const n = Number(v);
  if (!Number.isNaN(n) && String(v).trim() !== '') return new Date(n < 1e12 ? n * 1000 : n);
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const TIME_KEYS = ['utc', 'time', 'timestamp', 'ts', 'hour', 'date', 'bucket', 'startTime', 'from', 'fromUtc', 'localTime'];

// What unit does the dwell API return? 'minutes' | 'seconds' | 'ms'
export const DWELL_UNIT = 'minutes';

export function dwellToMinutes(v) {
  if (typeof v !== 'number') return null;
  if (DWELL_UNIT === 'seconds') return v / 60;
  if (DWELL_UNIT === 'ms') return v / 60000;
  return v;
}

export function formatDwell(v) {
  if (v == null || v === '') return '–';
  if (typeof v === 'string' && Number.isNaN(Number(v))) return v; // already formatted, e.g. "12m 30s"
  const mins = dwellToMinutes(Number(v));
  if (mins == null || Number.isNaN(mins)) return '–';
  if (mins < 1) return `${Math.round(mins * 60)}s`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export const formatTime = (d, opts = { hour: '2-digit', minute: '2-digit' }) =>
  d ? d.toLocaleTimeString([], opts) : '–';
export const formatDateTime = (d) =>
  d ? d.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
