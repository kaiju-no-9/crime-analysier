import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";
import { writeAuditLog } from "../services/audit.js";
import { sidecarChatQuery } from "../services/sidecar.js";

export async function chatQuery(req: Request, res: Response): Promise<void> {
  const { message, question, query: reqQuery, session_id, sessionId: altSessionId, language, lang } = req.body;
  const userText = message || question || reqQuery || "";
  const sessionId = session_id ?? altSessionId ?? crypto.randomUUID();
  const selectedLang = language ?? lang ?? "en";

  // Delegate RAG + LLM work to the Python ML sidecar.
  // The sidecar handles: semantic embedding retrieval, intent classification,
  // LLM generation, and citation enforcement.
  // Express owns: session persistence (Postgres) and audit logging.
  const sidecarResult = await sidecarChatQuery(userText);

  const answer = sidecarResult.error
    ? `ML service error: ${sidecarResult.error}`
    : sidecarResult.answer;
  const citations = sidecarResult.citations ?? [];
  const sourceType = sidecarResult.source_type ?? "none";

  // Persist session and messages to Postgres
  try {
    await prisma.chatSession.upsert({
      where: { chatSessionId: sessionId },
      create: {
        chatSessionId: sessionId,
        userId: req.user?.userId ?? "anonymous",
        language: language ?? "en",
        title: userText.slice(0, 100),
      },
      update: { updatedAt: new Date() },
    });

    await prisma.chatMessage.createMany({
      data: [
        {
          chatSessionId: sessionId,
          role: "user",
          content: userText,
        },
        {
          chatSessionId: sessionId,
          role: "assistant",
          content: answer,
          sourceType,
          citations: citations.length > 0 ? citations : undefined,
        },
      ],
    });
  } catch (err) {
    console.error("[Chat] Failed to persist session:", err);
  }

  if (req.user) {
    await writeAuditLog({
      userId: req.user.userId,
      email: req.user.email,
      action: "CHAT_QUERY",
      resource: "chat",
      resourceId: sessionId,
      details: {
        message_preview: userText.slice(0, 200),
        citations_count: citations.length,
        source_type: sourceType,
      },
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  sendSuccess(res, {
    answer,
    citations,
    source_type: sourceType,
    session_id: sessionId,
    language,
  });
}

export async function chatVoice(req: Request, res: Response): Promise<void> {
  // TODO: Bhashini integration for speech-to-text and text-to-speech
  // Requires BHASHINI_API_KEY from env
  sendSuccess(res, {
    answer: "Voice processing not yet implemented. Please use text queries.",
    citations: [],
    audio_response_url: "",
  });
}

export async function listSessions(req: Request, res: Response): Promise<void> {
  const userId = req.user?.userId;
  if (!userId) {
    sendError(res, 401, "UNAUTHORIZED", "Not authenticated");
    return;
  }

  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  const [sessions, total] = await Promise.all([
    prisma.chatSession.findMany({
      where: { userId },
      skip,
      take: limitNum,
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { messages: true } } },
    }),
    prisma.chatSession.count({ where: { userId } }),
  ]);

  sendSuccess(res, { sessions, total, page: pageNum });
}

export async function getSession(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);

  const session = await prisma.chatSession.findUnique({
    where: { chatSessionId: id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!session) {
    sendError(res, 404, "NOT_FOUND", "Session not found");
    return;
  }

  // Ensure user can only access their own sessions
  if (session.userId !== req.user?.userId) {
    sendError(res, 403, "FORBIDDEN", "Access denied");
    return;
  }

  sendSuccess(res, {
    messages: session.messages,
    metadata: {
      session_id: session.chatSessionId,
      language: session.language,
      title: session.title,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    },
  });
}

export async function exportSession(_req: Request, res: Response): Promise<void> {
  // TODO: PDF generation — integrate with a library like puppeteer or pdfkit
  sendError(res, 501, "NOT_IMPLEMENTED", "PDF export not yet implemented");
}

export async function deleteSession(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);

  const session = await prisma.chatSession.findUnique({
    where: { chatSessionId: id },
    select: { userId: true },
  });

  if (!session) {
    sendError(res, 404, "NOT_FOUND", "Session not found");
    return;
  }

  if (session.userId !== req.user?.userId) {
    sendError(res, 403, "FORBIDDEN", "Access denied");
    return;
  }

  await prisma.chatSession.delete({ where: { chatSessionId: id } });

  if (req.user) {
    await writeAuditLog({
      userId: req.user.userId,
      email: req.user.email,
      action: "CHAT_SESSION_DELETE",
      resource: "chat",
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  sendSuccess(res, { success: true });
}
