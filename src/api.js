const TOKEN_KEY = 'helios_auth_token';
const API_BASE_KEY = 'helios_api_base_url';

export function isNativeApp() {
  try {
    return Boolean(window.Capacitor?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function getPlatform() {
  try {
    return window.Capacitor?.getPlatform?.() || 'web';
  } catch {
    return 'web';
  }
}

export function getDefaultApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  if (isNativeApp()) {
    return getPlatform() === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';
  }
  return '';
}

export function getApiBaseUrl() {
  try {
    const saved = (localStorage.getItem(API_BASE_KEY) || '').trim().replace(/\/+$/, '');
    const defaultUrl = getDefaultApiBaseUrl();
    if (isNativeApp() && saved === 'http://10.0.2.2:3001' && defaultUrl !== saved) {
      return defaultUrl;
    }
    return saved || defaultUrl;
  } catch {
    return getDefaultApiBaseUrl();
  }
}

export function setApiBaseUrl(url) {
  try {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (clean) {
      localStorage.setItem(API_BASE_KEY, clean);
    } else {
      localStorage.removeItem(API_BASE_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

export function resolveUrl(pathOrUrl = '') {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  const base = getApiBaseUrl();
  if (!base) return pathOrUrl;
  return `${base}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

async function request(path, options = {}) {
  const { timeoutMs = 10000, ...fetchOptions } = options;
  const token = getStoredToken();
  const headers = new Headers(fetchOptions.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(resolveUrl(path), {
      ...fetchOptions,
      headers,
      signal: controller.signal,
      credentials: isNativeApp() ? 'omit' : 'include',
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Connection timed out. Check that the server at ${getApiBaseUrl() || 'the configured address'} is running.`);
    }
    if (err instanceof TypeError) {
      throw new Error(`Could not reach ${getApiBaseUrl() || 'the HELIOS server'}. Connect this phone to the same Wi-Fi as the server, or update Mobile App Server Settings.`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.error) message = err.error;
    } catch {
      // ignore non-json
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export const api = {
  getAuthConfig: () => request('/api/auth/config', { timeoutMs: 4000 }),
  getMe: () => request('/api/auth/me', { timeoutMs: 4000 }),

  register: async (payload) => {
    const data = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (data?.token) setStoredToken(data.token);
    return data;
  },

  login: async (payload) => {
    const data = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (data?.token) setStoredToken(data.token);
    return data;
  },

  googleSignIn: async (payload) => {
    const data = await request('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (data?.token) setStoredToken(data.token);
    return data;
  },

  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken('');
    }
  },

  getExportCsvUrl: () => {
    const token = getStoredToken();
    const path = token ? `/api/export/csv?token=${encodeURIComponent(token)}` : '/api/export/csv';
    return resolveUrl(path);
  },

  getData: () => request('/api/data'),

  createEvent: (payload) =>
    request('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updateEvent: (id, payload) =>
    request(`/api/events/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deleteEvent: (id) =>
    request(`/api/events/${id}`, {
      method: 'DELETE',
    }),

  uploadProofs: (eventId, files) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return request(`/api/events/${eventId}/proofs`, {
      method: 'POST',
      body: formData,
    });
  },

  deleteProof: (eventId, proofId) =>
    request(`/api/events/${eventId}/proofs/${proofId}`, {
      method: 'DELETE',
    }),

  createMember: (payload) =>
    request('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updateMember: (id, payload) =>
    request(`/api/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deleteMember: (id) =>
    request(`/api/members/${id}`, {
      method: 'DELETE',
    }),
};
