const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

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
