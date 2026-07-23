/**
 * packages/api-client/src/endpoints/admin.ts
 * GET  /admin/audit-log
 * GET  /admin/users
 * PUT  /admin/users/:id/role
 * GET  /admin/system/health
 */

import { apiClient } from '../client.js';
import type { AuditLogEntry, AuditLogParams, UserRecord, PaginatedResult, SystemHealth } from '../types.js';

export const adminApi = {
  async getAuditLog(params?: AuditLogParams): Promise<PaginatedResult<AuditLogEntry>> {
    const { data } = await apiClient.get<PaginatedResult<AuditLogEntry>>('/admin/audit-log', {
      params,
    });
    // Normalise: backend may return { logs: [], total: N } or paginated envelope
    if (Array.isArray(data)) {
      return { items: data as unknown as AuditLogEntry[], meta: { total: (data as any).length, page: 1, limit: 50, totalPages: 1 } };
    }
    return data;
  },

  async listUsers(params?: { page?: number; limit?: number; role?: string }): Promise<PaginatedResult<UserRecord>> {
    const { data } = await apiClient.get<PaginatedResult<UserRecord>>('/admin/users', { params });
    if (Array.isArray(data)) {
      return { items: data as unknown as UserRecord[], meta: { total: (data as any).length, page: 1, limit: 50, totalPages: 1 } };
    }
    return data;
  },

  async updateUserRole(userId: string, role: string): Promise<UserRecord> {
    const { data } = await apiClient.put<UserRecord>(`/admin/users/${userId}/role`, { role });
    return data;
  },

  async systemHealth(): Promise<SystemHealth> {
    const { data } = await apiClient.get<SystemHealth>('/admin/system/health');
    return data;
  },
};
