/**
 * apps/web/src/hooks/use-admin.ts
 * TanStack Query hooks for Admin API (audit log, users, system health).
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@workspace/api-client';
import type { AuditLogParams } from '@workspace/api-client';

export const ADMIN_KEYS = {
  auditLog: (params?: AuditLogParams) => ['admin', 'audit-log', params] as const,
  users: (params?: Record<string, unknown>) => ['admin', 'users', params] as const,
  health: () => ['admin', 'system', 'health'] as const,
};

export function useAuditLog(params?: AuditLogParams) {
  return useQuery({
    queryKey: ADMIN_KEYS.auditLog(params),
    queryFn: () => adminApi.getAuditLog(params),
    staleTime: 30_000,
  });
}

export function useUsers(params?: { page?: number; limit?: number; role?: string }) {
  return useQuery({
    queryKey: ADMIN_KEYS.users(params),
    queryFn: () => adminApi.listUsers(params),
    staleTime: 60_000,
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      adminApi.updateUserRole(userId, role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useSystemHealth() {
  return useQuery({
    queryKey: ADMIN_KEYS.health(),
    queryFn: () => adminApi.systemHealth(),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}
