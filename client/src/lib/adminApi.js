// client/src/lib/adminApi.js
// Small fetch wrapper for all admin calls. No extra dependencies.

const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'admin_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// UX-only check (is the token present and not expired?).
// Real security is enforced by the backend on every request.
export function isTokenValid() {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    );
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && path !== '/admin/login') {
    clearToken();
    window.location.href = '/admin/login';
    throw new Error('Session expired. Please log in again.');
  }
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const adminApi = {
  login: (email, password) =>
    request('/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  getStats: () => request('/admin/stats'),

  getAppointments: ({ page = 1, search = '', status = 'all' } = {}) => {
    const params = new URLSearchParams({ page, limit: 10 });
    if (search) params.set('search', search);
    if (status !== 'all') params.set('status', status);
    return request(`/admin/appointments?${params.toString()}`);
  },

  updateStatus: (id, status) =>
    request(`/admin/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteAppointment: (id) => request(`/admin/appointments/${id}`, { method: 'DELETE' }),
};