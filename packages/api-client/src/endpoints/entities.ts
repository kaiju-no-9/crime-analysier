/**
 * packages/api-client/src/endpoints/entities.ts
 * GET  /accused/:id
 * GET  /victims/:id
 * GET  /complainants/:id
 * GET  /employees/:id
 * GET  /units/:id
 * GET  /units/:id/cases
 * GET  /accused/:id/cases
 * GET  /accused/:id/network
 * GET  /accused/:id/transactions
 */

import { apiClient } from '../client.js';
import type { AccusedDetail, Victim, Complainant, EmployeeDetail, UnitDetail, Case, CaseNetwork } from '../types.js';

export const entitiesApi = {
  async getAccused(id: string): Promise<AccusedDetail> {
    const { data } = await apiClient.get<AccusedDetail>(`/accused/${id}`);
    return data;
  },

  async getVictim(id: string): Promise<Victim> {
    const { data } = await apiClient.get<Victim>(`/victims/${id}`);
    return data;
  },

  async getComplainant(id: string): Promise<Complainant> {
    const { data } = await apiClient.get<Complainant>(`/complainants/${id}`);
    return data;
  },

  async getEmployee(id: string): Promise<EmployeeDetail> {
    const { data } = await apiClient.get<EmployeeDetail>(`/employees/${id}`);
    return data;
  },

  async getUnit(id: string): Promise<UnitDetail> {
    const { data } = await apiClient.get<UnitDetail>(`/units/${id}`);
    return data;
  },

  async getUnitCases(unitId: string): Promise<Case[]> {
    const { data } = await apiClient.get<Case[]>(`/units/${unitId}/cases`);
    return data;
  },

  async getAccusedCases(accusedId: string): Promise<Case[]> {
    const { data } = await apiClient.get<Case[]>(`/accused/${accusedId}/cases`);
    return data;
  },

  async getAccusedNetwork(accusedId: string): Promise<CaseNetwork> {
    const { data } = await apiClient.get<CaseNetwork>(`/accused/${accusedId}/network`);
    return data;
  },

  async getAccusedTransactions(
    accusedId: string,
    params?: { from?: string; to?: string },
  ): Promise<unknown[]> {
    const { data } = await apiClient.get<unknown[]>(`/accused/${accusedId}/transactions`, {
      params,
    });
    return data;
  },
};
