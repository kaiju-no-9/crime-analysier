/**
 * packages/api-client/src/endpoints/cases.ts
 * GET  /cases                     — paginated list with filters
 * GET  /cases/:id                 — full case detail
 * GET  /cases/:id/accused
 * GET  /cases/:id/victims
 * GET  /cases/:id/complainants
 * GET  /cases/:id/arrests
 * GET  /cases/:id/acts-sections
 * GET  /cases/:id/chargesheet
 * GET  /cases/:id/timeline
 * GET  /cases/:id/similar
 * GET  /cases/:id/network
 */

import { apiClient } from '../client.js';
import type {
  Case,
  CaseListParams,
  PaginatedResult,
  Accused,
  Victim,
  Complainant,
  ArrestRecord,
  CaseActSection,
  CaseTimeline,
  SimilarCase,
  CaseNetwork,
} from '../types.js';

export const casesApi = {
  async list(params?: CaseListParams): Promise<PaginatedResult<Case>> {
    const { data } = await apiClient.get<PaginatedResult<Case>>('/cases', { params });
    return data;
  },

  async getCase(caseId: string): Promise<any> {
    const { data } = await apiClient.get<any>(`/cases/${encodeURIComponent(caseId)}`);
    return (data as any)?.data ?? data;
  },

  async getAccused(caseId: string): Promise<Accused[]> {
    const { data } = await apiClient.get<Accused[]>(`/cases/${caseId}/accused`);
    return data;
  },

  async getVictims(caseId: string): Promise<Victim[]> {
    const { data } = await apiClient.get<Victim[]>(`/cases/${caseId}/victims`);
    return data;
  },

  async getComplainants(caseId: string): Promise<Complainant[]> {
    const { data } = await apiClient.get<Complainant[]>(`/cases/${caseId}/complainants`);
    return data;
  },

  async getArrests(caseId: string): Promise<ArrestRecord[]> {
    const { data } = await apiClient.get<ArrestRecord[]>(`/cases/${caseId}/arrests`);
    return data;
  },

  async getActsSections(caseId: string): Promise<CaseActSection[]> {
    const { data } = await apiClient.get<CaseActSection[]>(`/cases/${caseId}/acts-sections`);
    return data;
  },

  async getChargesheet(caseId: string): Promise<unknown> {
    const { data } = await apiClient.get(`/cases/${caseId}/chargesheet`);
    return data;
  },

  async getTimeline(caseId: string): Promise<CaseTimeline[]> {
    const { data } = await apiClient.get<CaseTimeline[]>(`/cases/${caseId}/timeline`);
    return data;
  },

  async getSimilar(caseId: string, limit = 5): Promise<SimilarCase[]> {
    const { data } = await apiClient.get<SimilarCase[]>(`/cases/${caseId}/similar`, {
      params: { limit },
    });
    return data;
  },

  async getNetwork(caseId: string): Promise<any> {
    const { data } = await apiClient.get<any>(`/cases/${encodeURIComponent(caseId)}/network`);
    return (data as any)?.data ?? data;
  },
};
