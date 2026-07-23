/**
 * apps/web/src/hooks/use-cases.ts
 * TanStack Query hooks for the Cases API.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { casesApi } from '@workspace/api-client';
import type { CaseListParams } from '@workspace/api-client';

export const CASES_KEYS = {
  list: (params?: CaseListParams) => ['cases', 'list', params] as const,
  detail: (id: string) => ['cases', 'detail', id] as const,
  accused: (id: string) => ['cases', id, 'accused'] as const,
  victims: (id: string) => ['cases', id, 'victims'] as const,
  complainants: (id: string) => ['cases', id, 'complainants'] as const,
  timeline: (id: string) => ['cases', id, 'timeline'] as const,
  similar: (id: string) => ['cases', id, 'similar'] as const,
  network: (id: string) => ['cases', id, 'network'] as const,
};

export function useCasesList(params?: CaseListParams) {
  return useQuery({
    queryKey: CASES_KEYS.list(params),
    queryFn: () => casesApi.list(params),
    staleTime: 60_000,
    // Keep previous data while fetching new page
    placeholderData: (prev) => prev,
  });
}

export function useCaseDetail(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.detail(caseId ?? ''),
    queryFn: () => casesApi.getCase(caseId!),
    enabled: !!caseId,
    staleTime: 120_000,
  });
}

export function useCaseAccused(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.accused(caseId ?? ''),
    queryFn: () => casesApi.getAccused(caseId!),
    enabled: !!caseId,
    staleTime: 120_000,
  });
}

export function useCaseVictims(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.victims(caseId ?? ''),
    queryFn: () => casesApi.getVictims(caseId!),
    enabled: !!caseId,
    staleTime: 120_000,
  });
}

export function useCaseTimeline(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.timeline(caseId ?? ''),
    queryFn: () => casesApi.getTimeline(caseId!),
    enabled: !!caseId,
    staleTime: 120_000,
  });
}

export function useSimilarCases(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.similar(caseId ?? ''),
    queryFn: () => casesApi.getSimilar(caseId!),
    enabled: !!caseId,
    staleTime: 300_000,
  });
}

export function useCaseNetwork(caseId: string | undefined) {
  return useQuery({
    queryKey: CASES_KEYS.network(caseId ?? ''),
    queryFn: () => casesApi.getNetwork(caseId!),
    enabled: !!caseId,
    staleTime: 300_000,
  });
}
