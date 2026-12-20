const BASE = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/$/, '');
const MODE = (import.meta.env?.VITE_API_MODE || 'local').toLowerCase();
let tokenProvider = null;

export class ApiError extends Error {
  constructor(message, { status, code } = {}) { super(message); this.name = 'ApiError'; this.status = status; this.code = code; }
}
export const getApiMode = () => MODE === 'aws' ? 'aws' : 'local';
export const isAwsMode = () => getApiMode() === 'aws';
export const isApiConfigured = () => isAwsMode() && BASE.length > 0;
export const setAuthTokenProvider = (fn) => { tokenProvider = fn; }; // e.g. Cognito later

export async function apiRequest(path, { method = 'GET', body, timeoutMs = 15000, signal } = {}) {
  if (!isAwsMode()) throw new ApiError('AWS API is disabled in local mode.', { code: 'AWS_DISABLED' });
  if (!BASE) throw new ApiError('AWS API is not configured. Set VITE_API_BASE_URL in frontend/.env.', { code: 'API_NOT_CONFIGURED' });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  signal?.addEventListener('abort', () => ctrl.abort());
  try {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = tokenProvider ? await tokenProvider() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${BASE}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    const data = res.status === 204 ? null : await res.json();
    if (!res.ok) {
      const apiError = data?.error;
      throw new ApiError(apiError?.message || `Request failed (${res.status})`, {
        status: res.status,
        code: apiError?.code || 'HTTP_ERROR',
      });
    }
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(e.name === 'AbortError' ? 'Request timed out' : e.message, { code: 'NETWORK_ERROR' });
  } finally {
    clearTimeout(timer);
  }
}
