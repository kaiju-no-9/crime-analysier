/**
 * packages/api-client/src/index.ts
 * Public barrel export for @workspace/api-client
 */

export { apiClient, tokenStore } from './client.js';
export * from './types.js';

// Endpoint modules
export { authApi } from './endpoints/auth.js';
export { casesApi } from './endpoints/cases.js';
export { chatApi } from './endpoints/chat.js';
export { analyticsApi } from './endpoints/analytics.js';
export { entitiesApi } from './endpoints/entities.js';
export { graphApi } from './endpoints/graph.js';
export type { GraphQueryResult, CentralityNode, ShortestPathResult } from './endpoints/graph.js';
export { adminApi } from './endpoints/admin.js';
export { etlApi } from './endpoints/etl.js';
export type { ETLRunResult } from './endpoints/etl.js';
