/**
 * packages/api-client/src/endpoints/etl.ts
 * POST /etl/run — Trigger Neo4j graph rebuild + re-embedding (supervisor only)
 */

import { apiClient } from '../client.js';

export interface ETLRunResult {
  status: 'ok' | 'error';
  neo4j?: { nodesCreated: number; relationshipsCreated: number };
  embeddings?: { chunksIndexed: number };
  error?: string;
}

export const etlApi = {
  async run(): Promise<ETLRunResult> {
    const { data } = await apiClient.post<ETLRunResult>('/etl/run');
    return data;
  },
};
