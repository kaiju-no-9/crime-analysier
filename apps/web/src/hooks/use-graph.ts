/**
 * apps/web/src/hooks/use-graph.ts
 * TanStack Query hooks for the Knowledge Graph API.
 */

import { useQuery, useMutation } from '@tanstack/react-query';
import { graphApi, entitiesApi } from '@workspace/api-client';
import type { GraphQueryRequest } from '@workspace/api-client';

export const GRAPH_KEYS = {
  communities: () => ['graph', 'communities'] as const,
  centrality: (algo?: string) => ['graph', 'centrality', algo] as const,
  accusedNetwork: (id: string) => ['graph', 'accused-network', id] as const,
  caseNetwork: (id: string) => ['graph', 'case-network', id] as const,
};

export function useGraphQuery() {
  return useMutation({
    mutationFn: (req: GraphQueryRequest) => graphApi.query(req),
  });
}

export function useCommunities() {
  return useQuery({
    queryKey: GRAPH_KEYS.communities(),
    queryFn: () => graphApi.getCommunities(),
    staleTime: 300_000,
  });
}

export function useCentrality(algorithm?: 'pagerank' | 'betweenness' | 'degree') {
  return useQuery({
    queryKey: GRAPH_KEYS.centrality(algorithm),
    queryFn: () => graphApi.getCentrality({ algorithm, limit: 50 }),
    staleTime: 300_000,
  });
}

export function useAccusedNetwork(accusedId: string | undefined) {
  return useQuery({
    queryKey: GRAPH_KEYS.accusedNetwork(accusedId ?? ''),
    queryFn: () => entitiesApi.getAccusedNetwork(accusedId!),
    enabled: !!accusedId,
    staleTime: 300_000,
  });
}
