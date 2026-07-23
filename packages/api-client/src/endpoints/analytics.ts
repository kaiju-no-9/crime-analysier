/**
 * packages/api-client/src/endpoints/analytics.ts
 * GET  /analytics/hotspots
 * GET  /analytics/trends
 * GET  /analytics/patterns
 * GET  /analytics/demographics
 * GET  /analytics/forecast
 * POST /analytics/custom
 * GET  /analytics/risk-flags
 * POST /analytics/risk-flags/review
 */

import { apiClient } from '../client.js';
import type {
  HotspotCluster,
  HotspotsParams,
  TrendsResponse,
  TrendsParams,
  DemographicsData,
  RiskFlag,
} from '../types.js';

export const analyticsApi = {
  async getHotspots(params?: HotspotsParams): Promise<HotspotCluster[]> {
    const { data } = await apiClient.get<HotspotCluster[]>('/analytics/hotspots', { params });
    // Normalise — backend may return { clusters: [...] } or a bare array
    return Array.isArray(data) ? data : (data as any).clusters ?? [];
  },

  async getTrends(params?: TrendsParams): Promise<TrendsResponse> {
    const { data } = await apiClient.get<TrendsResponse>('/analytics/trends', { params });
    return data;
  },

  async getPatterns(params?: Record<string, string>): Promise<unknown> {
    const { data } = await apiClient.get('/analytics/patterns', { params });
    return data;
  },

  async getDemographics(params?: Record<string, string>): Promise<DemographicsData> {
    const { data } = await apiClient.get<DemographicsData>('/analytics/demographics', { params });
    return data;
  },

  async getForecast(params?: Record<string, string>): Promise<unknown> {
    const { data } = await apiClient.get('/analytics/forecast', { params });
    return data;
  },

  async custom(body: Record<string, unknown>): Promise<unknown> {
    const { data } = await apiClient.post('/analytics/custom', body);
    return data;
  },

  async getRiskFlags(): Promise<RiskFlag[]> {
    const { data } = await apiClient.get<RiskFlag[]>('/analytics/risk-flags');
    return Array.isArray(data) ? data : (data as any).flags ?? [];
  },

  async reviewRiskFlag(
    flagId: string,
    decision: 'approved' | 'rejected',
    notes?: string,
  ): Promise<void> {
    await apiClient.post('/analytics/risk-flags/review', { flagId, decision, notes });
  },
};
