/**
 * packages/api-client/src/endpoints/graph.ts
 * POST /graph/query
 * GET  /graph/communities
 * GET  /graph/centrality
 * GET  /graph/shortest-path
 */

import { apiClient } from '../client.js';
import type { GraphQueryRequest, NetworkNode, NetworkEdge, CommunityGroup } from '../types.js';

export interface GraphQueryResult {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  rawResult?: unknown;
}

export interface CentralityNode {
  id: string;
  label: string;
  score: number;
}

export interface ShortestPathResult {
  path: NetworkNode[];
  length: number;
}

export const graphApi = {
  async query(req: GraphQueryRequest): Promise<GraphQueryResult> {
    const { data } = await apiClient.post<GraphQueryResult>('/graph/query', req);
    return data;
  },

  async getCommunities(): Promise<CommunityGroup[]> {
    const { data } = await apiClient.get<CommunityGroup[]>('/graph/communities');
    return Array.isArray(data) ? data : (data as any).communities ?? [];
  },

  async getCentrality(params?: {
    algorithm?: 'pagerank' | 'betweenness' | 'degree';
    limit?: number;
  }): Promise<CentralityNode[]> {
    const { data } = await apiClient.get<CentralityNode[]>('/graph/centrality', { params });
    return data;
  },

  async getShortestPath(params: {
    sourceId: string;
    targetId: string;
    maxDepth?: number;
  }): Promise<ShortestPathResult> {
    const { data } = await apiClient.get<ShortestPathResult>('/graph/shortest-path', { params });
    return data;
  },

  async accusedNetwork(name: string): Promise<GraphQueryResult> {
    const { data } = await apiClient.get<GraphQueryResult>('/graph/accused-network', { params: { name } });
    return data;
  },
};
