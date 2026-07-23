/**
 * apps/web/src/hooks/use-analytics.ts
 * TanStack Query hooks for the Analytics API.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { analyticsApi } from '@workspace/api-client';
import type { HotspotsParams, TrendsParams } from '@workspace/api-client';

export const ANALYTICS_KEYS = {
  hotspots: (params?: HotspotsParams) => ['analytics', 'hotspots', params] as const,
  trends: (params?: TrendsParams) => ['analytics', 'trends', params] as const,
  demographics: (params?: Record<string, string>) => ['analytics', 'demographics', params] as const,
  riskFlags: () => ['analytics', 'risk-flags'] as const,
};

export function useHotspots(params?: HotspotsParams) {
  return useQuery({
    queryKey: ANALYTICS_KEYS.hotspots(params),
    queryFn: () => analyticsApi.getHotspots(params),
    staleTime: 120_000,
  });
}

export function useTrends(params?: TrendsParams) {
  return useQuery({
    queryKey: ANALYTICS_KEYS.trends(params),
    queryFn: () => analyticsApi.getTrends(params),
    staleTime: 120_000,
  });
}

export function useDemographics(params?: Record<string, string>) {
  return useQuery({
    queryKey: ANALYTICS_KEYS.demographics(params),
    queryFn: () => analyticsApi.getDemographics(params),
    staleTime: 120_000,
  });
}

export function useRiskFlags() {
  return useQuery({
    queryKey: ANALYTICS_KEYS.riskFlags(),
    queryFn: () => analyticsApi.getRiskFlags(),
    staleTime: 60_000,
  });
}

export function useReviewRiskFlag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      flagId,
      decision,
      notes,
    }: {
      flagId: string;
      decision: 'approved' | 'rejected';
      notes?: string;
    }) => analyticsApi.reviewRiskFlag(flagId, decision, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ANALYTICS_KEYS.riskFlags() });
    },
  });
}
