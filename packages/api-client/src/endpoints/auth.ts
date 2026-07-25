/**
 * packages/api-client/src/endpoints/auth.ts
 * POST /auth/login | POST /auth/refresh | POST /auth/logout | GET /auth/me
 */

import { apiClient, tokenStore } from '../client.js';
import type { LoginResponse, AuthUser } from '../types.js';

export const authApi = {
  /**
   * Login with email + role.
   * With DEV_AUTH_BYPASS=true on the server, no real password check happens.
   * Stores the returned JWT automatically via tokenStore.
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { email, password });
    tokenStore.set(data.token, data.refreshToken, data.user);
    // Also persist role for legacy `useAuth` hook compatibility
    if (data.user) {
      localStorage.setItem('user_role', data.user.role || 'admin');
      localStorage.setItem('nd_user', JSON.stringify(data.user));
    }
    return data;
  },

  async refresh(): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/refresh');
    tokenStore.set(data.token, data.refreshToken, data.user);
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout').catch(() => null);
    tokenStore.clear();
  },

  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>('/auth/me');
    return data;
  },
};
