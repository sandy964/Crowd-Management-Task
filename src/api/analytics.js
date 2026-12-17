import { post, getSiteId } from './client';
import {
  pickList, pickNumber, first, toDate, TIME_KEYS, dwellToMinutes,
} from './normalize';

/* ------------------------------------------------------------------
 * ONE place to adjust if Swagger differs from my assumptions:
 *   - ENDPOINTS      : paths
 *   - rangeBody()    : request body for date-range queries
 *   - entriesBody()  : request body for the paginated entries call
 *   - the normalise* functions below: response field names
 * ------------------------------------------------------------------ */
const ENDPOINTS = {
  login: '/api/auth/login',
  dwell: '/api/analytics/dwell',
  footfall: '/api/analytics/footfall',
  occupancy: '/api/analytics/occupancy',
  demographics: '/api/analytics/demographics',
  entries: '/api/analytics/entry-exit',
};

const rangeBody = (from, to) => ({
  siteId: getSiteId(),
  fromUtc: from.getTime(),
  toUtc: to.getTime(),
});

const entriesBody = (from, to, page, pageSize) => ({
  ...rangeBody(from, to),
  pageNumber: page,
  pageSize,
});

/* ----------------------------- auth ----------------------------- */
// Looks for a site id anywhere sensible in the login response.
function findSiteId(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 3) return null;
  const direct = first(obj, ['siteId', 'site_id', 'defaultSiteId']);
  if (direct != null && typeof direct !== 'object') return direct;
  for (const k of ['sites', 'siteIds', 'site']) {
    const v = obj[k];
    const item = Array.isArray(v) ? v[0] : v;
    if (item != null) {
      if (typeof item !== 'object') return item;
      const id = first(item, ['id', '_id', 'siteId']);
      if (id != null) return id;
    }
  }
  for (const v of Object.values(obj)) {
    const r = findSiteId(v, depth + 1);
    if (r != null) return r;
  }
  return null;
}

// Dev helper: shows the response structure with values replaced by their types.
// Tokens/secrets are never printed; only fields whose name contains "site" keep their value.
function shapeOf(v, key = '', depth = 0) {
  if (/site/i.test(key) && (typeof v !== 'object' || v === null)) return v;
  if (Array.isArray(v)) return depth > 3 ? '[…]' : v.slice(0, 2).map((x) => shapeOf(x, key, depth + 1));
  if (v && typeof v === 'object') {
    if (depth > 3) return '{…}';
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shapeOf(x, k, depth + 1)]));
  }
  return typeof v;
}

// A JWT is header.payload.signature; the payload is readable base64url JSON.
function decodeJwt(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(part))));
  } catch {
    return null;
  }
}

export async function login(email, password) {
  const res = await post(ENDPOINTS.login, { email, password }, { auth: false });
  if (import.meta.env.DEV) console.info('Login response shape:', JSON.stringify(shapeOf(res), null, 2));
  const token =
    first(res, ['token', 'accessToken', 'access_token', 'jwt']) ||
    first(res?.data, ['token', 'accessToken', 'access_token', 'jwt']);
  if (!token) throw new Error('Login succeeded but no token was returned.');
  const claims = decodeJwt(token);
  if (import.meta.env.DEV) console.info('Token claims shape:', JSON.stringify(shapeOf(claims), null, 2));
  return { token, siteId: findSiteId(res) ?? findSiteId(claims) };
}

/* ------------------------- summary metrics ----------------------- */
export async function getFootfall(from, to) {
  const res = await post(ENDPOINTS.footfall, rangeBody(from, to));
  return pickNumber(res, ['footfall', 'totalFootfall', 'count', 'total', 'value']);
}

export async function getDwell(from, to) {
  const res = await post(ENDPOINTS.dwell, rangeBody(from, to));
  const raw = first(res, ['avgDwellMinutes', 'avgDwellTime', 'averageDwellTime', 'avgDwell', 'dwell', 'dwellTime', 'value'])
    ?? first(res?.data, ['avgDwellMinutes', 'avgDwellTime', 'averageDwellTime', 'avgDwell', 'dwell', 'dwellTime', 'value']);
  if (typeof raw === 'string' && Number.isNaN(Number(raw))) return { label: raw, minutes: null };
  const n = pickNumber(res, ['avgDwellMinutes', 'avgDwellTime', 'averageDwellTime', 'avgDwell', 'dwell', 'dwellTime', 'avg', 'value']);
  return { label: null, minutes: n == null ? null : dwellToMinutes(n) };
}

/* --------------------------- time series ------------------------- */
export async function getOccupancySeries(from, to) {
  const res = await post(ENDPOINTS.occupancy, rangeBody(from, to));
  return pickList(res)
    .map((p) => ({
      t: toDate(first(p, TIME_KEYS))?.getTime(),
      value: pickNumber(p, ['occupancy', 'count', 'value', 'avg', 'total']),
    }))
    .filter((p) => p.t != null && p.value != null)
    .sort((a, b) => a.t - b.t);
}

const MALE = ['male', 'Male', 'maleCount', 'males', 'M'];
const FEMALE = ['female', 'Female', 'femaleCount', 'females', 'F'];

export async function getDemographics(from, to) {
  const res = await post(ENDPOINTS.demographics, rangeBody(from, to));
  const list = pickList(res);

  const series = list
    .map((p) => ({
      t: toDate(first(p, TIME_KEYS))?.getTime(),
      male: pickNumber(p, MALE) ?? 0,
      female: pickNumber(p, FEMALE) ?? 0,
    }))
    .filter((p) => p.t != null)
    .sort((a, b) => a.t - b.t);

  let male = series.reduce((s, p) => s + p.male, 0);
  let female = series.reduce((s, p) => s + p.female, 0);
  if (!series.length) { // endpoint returned plain totals
    male = pickNumber(res, MALE) ?? 0;
    female = pickNumber(res, FEMALE) ?? 0;
  }
  return { series, male, female };
}

/* ----------------------------- entries --------------------------- */
export async function getEntries(from, to, page, pageSize) {
  const res = await post(ENDPOINTS.entries, entriesBody(from, to, page, pageSize));
  const rows = pickList(res).map((r, i) => {
    const entry = toDate(first(r, ['entryTime', 'entryUtc', 'entry', 'entryAt', 'inTime', 'entryTimestamp']));
    const exit = toDate(first(r, ['exitTime', 'exitUtc', 'exit', 'exitAt', 'outTime', 'exitTimestamp']));
    const dwellRaw = first(r, ['dwellTime', 'dwell', 'dwellMinutes', 'duration']);
    return {
      id: first(r, ['id', '_id', 'visitId', 'personId']) ?? `${page}-${i}`,
      name: first(r, ['name', 'visitorName', 'personName', 'fullName']) ?? 'Unknown visitor',
      gender: first(r, ['gender', 'sex']) ?? '–',
      entry,
      exit,
      dwell: dwellRaw ?? (entry && exit ? (exit - entry) / 60000 : null),
    };
  });
  const total = pickNumber(res, ['totalRecords', 'totalCount', 'total', 'totalItems', 'totalElements']);
  const totalPages = pickNumber(res, ['totalPages', 'pageCount', 'pages']);
  return { rows, total, totalPages };
}
