// Thin fetch wrapper. The token lives in sessionStorage and is never logged.
const BASE = import.meta.env.VITE_API_BASE || '';
const KEY = 'cms_token';

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export const getToken = () => sessionStorage.getItem(KEY);
export const setToken = (t) => (t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY));
export const apiBase = BASE;

// The analytics endpoints are scoped to a site. It comes from the login response
// (or VITE_SITE_ID as a fallback) and is kept for the browser session.
const SITE_KEY = 'cms_site';
export const getSiteId = () => sessionStorage.getItem(SITE_KEY) || import.meta.env.VITE_SITE_ID || null;
export const setSiteId = (id) => (id ? sessionStorage.setItem(SITE_KEY, String(id)) : sessionStorage.removeItem(SITE_KEY));

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function post(path, body = {}, { auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }

  if (!res.ok) {
    if (res.status === 401 && auth) onUnauthorized();
    const msg = (data && (data.message || data.error)) || `Request failed (${res.status})`;
    throw new ApiError(typeof msg === 'string' ? msg : 'Request failed', res.status);
  }
  return data;
}
