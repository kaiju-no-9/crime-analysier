/**
 * packages/api-client/src/endpoints/chat.ts
 * POST /chat/query
 * POST /chat/voice
 * GET  /chat/sessions
 * GET  /chat/sessions/:id
 * GET  /chat/sessions/:id/export
 * DELETE /chat/sessions/:id
 */

import { apiClient } from '../client.js';
import type {
  ChatQueryRequest,
  ChatQueryResponse,
  ChatSession,
  ChatMessage,
} from '../types.js';

export const chatApi = {
  async query(req: ChatQueryRequest): Promise<ChatQueryResponse> {
    const { data } = await apiClient.post<ChatQueryResponse>('/chat/query', req);
    return data;
  },

  async voice(audioBlob: Blob): Promise<ChatQueryResponse> {
    const form = new FormData();
    form.append('audio', audioBlob, 'voice.webm');
    const { data } = await apiClient.post<ChatQueryResponse>('/chat/voice', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async listSessions(params?: { page?: number; limit?: number }): Promise<ChatSession[]> {
    const { data } = await apiClient.get<ChatSession[]>('/chat/sessions', { params });
    return data;
  },

  async getSession(sessionId: string): Promise<{ session: ChatSession; messages: ChatMessage[] }> {
    const { data } = await apiClient.get(`/chat/sessions/${sessionId}`);
    return data;
  },

  async exportSession(sessionId: string): Promise<string> {
    const { data } = await apiClient.get<string>(`/chat/sessions/${sessionId}/export`);
    return data;
  },

  async deleteSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/chat/sessions/${sessionId}`);
  },
};
