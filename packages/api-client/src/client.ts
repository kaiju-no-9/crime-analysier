/**
 * packages/api-client/src/client.ts
 *
 * Central Axios instance used by all endpoint modules.
 *
 * Features:
 *  - Reads baseURL from VITE_API_URL (or defaults to http://localhost:3000/api/v1)
 *  - Request interceptor: injects JWT from localStorage
 *  - Response interceptor: unwraps { success, data } envelope; on 401 clears token
 *    and redirects to /login
 */

import axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

// Vite injects import.meta.env at build time; fall back gracefully in Node/test env
const resolveBaseURL = (): string => {
  try {
    // @ts-ignore – Vite env
    return import.meta.env?.VITE_API_URL ?? 'http://localhost:3000/api/v1';
  } catch {
    return 'http://localhost:3000/api/v1';
  }
};

export const apiClient: AxiosInstance = axios.create({
  baseURL: resolveBaseURL(),
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request interceptor — attach JWT ────────────────────────────────────────
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('nd_token') : null;
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    // Dev bypass header: tells backend to skip real JWT validation
    const devBypass = typeof window !== 'undefined' ? localStorage.getItem('nd_dev_bypass') : null;
    if (devBypass === 'true' && config.headers) {
      config.headers['X-Dev-Bypass'] = 'true';
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response interceptor — unwrap envelope, handle auth errors ──────────────
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Backend sends { success: true, data: {...} } — unwrap to plain data
    if (response.data && 'success' in response.data && 'data' in response.data) {
      response.data = response.data.data;
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale credentials and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nd_token');
        localStorage.removeItem('nd_refresh_token');
        localStorage.removeItem('nd_user');
        // Only redirect if not already on login page
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

// ─── Token helpers ────────────────────────────────────────────────────────────
export const tokenStore = {
  set(token: string, refresh?: string, user?: object) {
    localStorage.setItem('nd_token', token);
    if (refresh) localStorage.setItem('nd_refresh_token', refresh);
    if (user) localStorage.setItem('nd_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('nd_token');
    localStorage.removeItem('nd_refresh_token');
    localStorage.removeItem('nd_user');
    localStorage.removeItem('user_role');
  },
  getUser<T = { role: string; email: string; userId: string }>(): T | null {
    const raw = localStorage.getItem('nd_user');
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  },
  getToken(): string | null {
    return localStorage.getItem('nd_token');
  },
};
