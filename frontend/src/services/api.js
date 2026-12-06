const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/**
 * Resolves uploaded media paths (e.g. `/uploads/...` or stale `http://` upload URLs)
 * against the configured `VITE_API_BASE_URL` so images/videos load reliably across origins.
 */
export function resolveMediaUrl(url) {
  if (!url) return '';
  const clean = String(url).trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return clean;

  if (clean.startsWith('/uploads/')) {
    return API_BASE ? `${API_BASE}${clean}` : clean;
  }

  const uploadMatch = clean.match(/^https?:\/\/[^/]+(\/uploads\/.+)$/i);
  if (uploadMatch && API_BASE) {
    return `${API_BASE}${uploadMatch[1]}`;
  }

  return clean;
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('araku_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  if (!isJson || !data) {
    throw new Error('Backend API is not connected (configure VITE_API_BASE_URL).');
  }
  return data;
}

export const api = {
  get: (url) => apiRequest(url),
  post: (url, body) =>
    apiRequest(url, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  put: (url, body) =>
    apiRequest(url, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  patch: (url, body) =>
    apiRequest(url, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  del: (url) => apiRequest(url, { method: 'DELETE' }),
};
