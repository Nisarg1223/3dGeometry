const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api');

function getAuthHeaders() {
  const token = localStorage.getItem('geokit_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

// Auth
export function registerUser(payload) {
  return apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
}

export function loginUser(payload) {
  return apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
}

export function fetchMe() {
  return apiRequest('/auth/me');
}

// Projects & Presets
export function fetchProjects() {
  return apiRequest('/projects');
}

export function createProject(payload) {
  return apiRequest('/projects', { method: 'POST', body: JSON.stringify(payload) });
}

export function fetchPresets({ slug = '', projectId = 'all' } = {}) {
  const params = new URLSearchParams();
  if (slug) params.set('slug', slug);
  if (projectId && projectId !== 'all') params.set('projectId', projectId);
  return apiRequest(`/presets?${params.toString()}`);
}

export function savePreset(payload) {
  return apiRequest('/presets', { method: 'POST', body: JSON.stringify(payload) });
}

export function updatePreset(id, payload) {
  return apiRequest(`/presets/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function duplicatePreset(id) {
  return apiRequest(`/presets/${id}/duplicate`, { method: 'POST' });
}

export function deletePreset(id) {
  return apiRequest(`/presets/${id}`, { method: 'DELETE' });
}

// Billing
export function fetchBillingStatus() {
  return apiRequest('/billing/status');
}

export function createCheckoutSession() {
  return apiRequest('/billing/checkout', { method: 'POST' });
}

export function openPortal() {
  return apiRequest('/billing/portal', { method: 'POST' });
}

export async function exportBundle(id, format) {
  const res = await fetch(API_BASE + '/exports/' + encodeURIComponent(id) + '/' + format, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw Error((await res.json().catch(() => ({}))).error || 'Export unavailable.');
  if (res.headers.get('content-type')?.includes('text/html')) throw Error('Connect the export API first.');
  return format === 'html' ? res.json() : new Uint8Array(await res.arrayBuffer());
}

// Keep the active editor and any unsaved changes open during Google consent.
export function loginGoogle() {
  const url = new URL(API_BASE, location.origin);
  url.pathname = url.pathname.replace(/\/api\/?$/, '') + '/auth/google';
  return new Promise((resolve, reject) => {
    const popup = window.open(url.href, '_blank', 'popup,width=520,height=680');
    if (!popup) return reject(new Error('Allow pop-ups for Tilzo Labs and try again.'));

    function cleanUp() {
      clearInterval(timer);
      window.removeEventListener('message', receive);
      popup.close();
    }
    function receive(event) {
      if (event.source !== popup || event.origin !== url.origin || event.data?.type !== 'geomotion-google') return;
      cleanUp();
      const { token, error } = event.data;
      if (!token) return reject(new Error(error || 'Google sign-in failed.'));
      apiRequest('/auth/me', { headers: { Authorization: 'Bearer ' + token } })
        .then(({ user }) => resolve({ user, token }), reject);
    }
    window.addEventListener('message', receive);
    const deadline = Date.now() + 600000;
    const timer = setInterval(() => {
      if (!popup.closed && Date.now() < deadline) return;
      cleanUp();
      reject(new Error('Google sign-in was closed or expired. Try again.'));
    }, 750);
  });
}
