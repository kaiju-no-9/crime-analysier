/**
 * packages/api-client/src/types.ts
 *
 * Shared TypeScript interfaces that mirror every Express API response shape.
 * Keep these in sync with the backend validators / controllers.
 */

// ─── Pagination ─────────────────────────────────────────────────────────────
export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginatedMeta;
}

// ─── Auth ────────────────────────────────────────────────────────────────────
export interface AuthUser {
  userId: string;
  email: string;
  role: string;
  name?: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  user: AuthUser;
}

// ─── Cases ───────────────────────────────────────────────────────────────────
export interface Case {
  id: string;
  crimeNo: string;
  station: string;
  district: string;
  crimeType: string;
  status: string;
  date: string;
  sections: string[];
  description?: string;
  accusedCount: number;
  victimCount?: number;
  latitude?: number;
  longitude?: number;
}

export interface CaseListParams {
  q?: string;
  status?: string;
  station?: string;
  crimeType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface Accused {
  id: string;
  name: string;
  dob?: string;
  address?: string;
  riskScore?: number;
  priorOffenses?: number;
}

export interface Victim {
  id: string;
  name: string;
  dob?: string;
  gender?: string;
  address?: string;
}

export interface Complainant {
  id: string;
  name: string;
  phone?: string;
  address?: string;
}

export interface ArrestRecord {
  id: string;
  accusedId: string;
  accusedName: string;
  arrestDate: string;
  arrestingOfficer?: string;
}

export interface CaseActSection {
  act: string;
  section: string;
  description?: string;
}

export interface CaseTimeline {
  date: string;
  title: string;
  description?: string;
  officerId?: string;
}

export interface SimilarCase {
  id: string;
  crimeNo: string;
  similarity: number;
  crimeType: string;
  station: string;
}

export interface CaseNetwork {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

// ─── Chat ────────────────────────────────────────────────────────────────────
export interface ChatMessage {
  role: 'user' | 'ai' | 'assistant';
  content: string;
  citations?: string[];
  timestamp: string;
}

export interface ChatQueryRequest {
  question: string;
  sessionId?: string;
  lang?: 'en' | 'kn';
}

export interface ChatQueryResponse {
  answer: string;
  citations?: string[];
  sessionId: string;
  sql?: string;
  cypher?: string;
}

export interface ChatSession {
  id: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}

// ─── Analytics ───────────────────────────────────────────────────────────────
export interface HotspotCluster {
  id: number | string;
  lat: number;
  lng: number;
  intensity: number;
  crimeType?: string;
  count: number;
  label?: string;
}

export interface HotspotsParams {
  crimeType?: string;
  from?: string;
  to?: string;
  station?: string;
  limit?: number;
}

export interface TrendPoint {
  month: string;
  [crimeType: string]: number | string;
}

export interface TrendsParams {
  from?: string;
  to?: string;
  station?: string;
  crimeType?: string;
  groupBy?: 'month' | 'week' | 'quarter';
}

export interface TrendsResponse {
  series: TrendPoint[];
  anomalies?: { month: string; flag: string }[];
  summary?: Record<string, number>;
}

export interface DemographicsData {
  ageGroups: { label: string; count: number }[];
  genderSplit: { label: string; count: number }[];
  topCrimeTypes: { label: string; count: number }[];
}

export interface RiskFlag {
  id: string;
  accusedId: string;
  accusedName?: string;
  riskScore: number;
  shapValues?: { feature: string; value: number }[];
  status?: 'pending' | 'approved' | 'rejected';
}

// ─── Entities ────────────────────────────────────────────────────────────────
export interface AccusedDetail extends Accused {
  gender?: string;
  nationality?: string;
  occupation?: string;
  caseCount?: number;
}

export interface EmployeeDetail {
  id: string;
  name: string;
  rank?: string;
  station?: string;
  role?: string;
  status?: string;
  lastLogin?: string;
}

export interface UnitDetail {
  id: string;
  name: string;
  type?: string;
  jurisdiction?: string;
  officerCount?: number;
}

// ─── Graph / Network ─────────────────────────────────────────────────────────
export interface NetworkNode {
  id: string;
  label: string;
  type: 'Case' | 'Accused' | 'Victim' | 'Employee' | string;
  properties?: Record<string, unknown>;
}

export interface NetworkEdge {
  source: string;
  target: string;
  type: string;
  weight?: number;
}

export interface GraphQueryRequest {
  cypher?: string;
  query?: string;
  limit?: number;
  naturalQuery?: string;
}

export interface CommunityGroup {
  id: string;
  members: string[];
  size: number;
  dominantCrimeType?: string;
}

// ─── Admin ───────────────────────────────────────────────────────────────────
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  email?: string;
  role?: string;
  action: string;
  resource?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}

export interface AuditLogParams {
  from?: string;
  to?: string;
  userId?: string;
  action?: string;
  page?: number;
  limit?: number;
}

export interface UserRecord {
  id: string;
  email: string;
  name?: string;
  role: string;
  status?: string;
  lastLogin?: string;
  createdAt?: string;
}

// ─── System ──────────────────────────────────────────────────────────────────
export interface SystemHealth {
  postgres: 'ok' | 'degraded' | 'down';
  neo4j: 'ok' | 'degraded' | 'down';
  sidecar: 'ok' | 'degraded' | 'down';
  uptime?: number;
}
