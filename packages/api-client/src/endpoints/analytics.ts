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
  async getHotspots(params?: HotspotsParams): Promise<any> {
    const { data } = await apiClient.get('/analytics/hotspots', { params });
    const resData = (data as any)?.data ?? data;
    if (Array.isArray(resData)) return resData;
    return {
      ml_dbscan_hotspots: resData.ml_dbscan_hotspots ?? [],
      sql_grid_hotspots: resData.sql_grid_hotspots ?? [],
      clusters: resData.clusters ?? resData.ml_dbscan_hotspots ?? [],
    };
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
    const { data } = await apiClient.get<any>('/analytics/risk-flags');
    const resData = (data as any)?.data ?? data;
    const rawList = Array.isArray(resData) 
      ? resData 
      : resData?.flagged?.flags ?? resData?.flagged ?? resData?.flags ?? [];
    const list = Array.isArray(rawList) ? rawList : [];
    return list.map((item: any) => ({
      ...item,
      reasons: item.reasons ?? item.top_factors?.map((f: any) => typeof f === 'string' ? f : f.factor) ?? []
    }));
  },

  async reviewRiskFlag(
    accusedName: string,
    reviewer: string,
    decision: 'approved' | 'dismissed',
  ): Promise<void> {
    await apiClient.post('/analytics/risk-flags/review', {
      accused_name: accusedName,
      reviewer,
      decision,
    });
  },
};
