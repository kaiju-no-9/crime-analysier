/**
 * apps/web/src/hooks/use-chat.ts
 * Mutation + session management hooks for the Chat API.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatApi } from '@workspace/api-client';
import type { ChatQueryRequest, ChatMessage } from '@workspace/api-client';

export const CHAT_KEYS = {
  sessions: () => ['chat', 'sessions'] as const,
  session: (id: string) => ['chat', 'session', id] as const,
};

/**
 * useChatQuery — mutation that sends a question to the RAG pipeline.
 * Returns { mutate, data, isPending, isError }.
 */
export function useChatQuery() {
  return useMutation({
    mutationFn: (req: ChatQueryRequest) => chatApi.query(req),
  });
}

/**
 * useChatSessions — lists the authenticated user's chat threads.
 */
export function useChatSessions() {
  return useQuery({
    queryKey: CHAT_KEYS.sessions(),
    queryFn: () => chatApi.listSessions(),
    staleTime: 60_000,
    // Sessions may not exist if backend has none — return empty array gracefully
    select: (data) => data ?? [],
  });
}

/**
 * useChatSession — loads full message history for a specific session.
 */
export function useChatSession(sessionId: string | undefined) {
  return useQuery({
    queryKey: CHAT_KEYS.session(sessionId ?? ''),
    queryFn: () => chatApi.getSession(sessionId!),
    enabled: !!sessionId,
    staleTime: 30_000,
  });
}

/**
 * useDeleteSession
 */
export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => chatApi.deleteSession(sessionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAT_KEYS.sessions() });
    },
  });
}
