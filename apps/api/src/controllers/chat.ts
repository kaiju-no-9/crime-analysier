import type { Request, Response } from "express";
import { prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";
import { generateLLMResponse, buildRAGPrompt } from "../services/llm.js";
import { writeAuditLog } from "../services/audit.js";

// Generate a simple hash-based embedding from text for demo purposes.
// In production, replace with a call to a real embedding service (e.g. all-MiniLM-L6-v2 via Ollama).
function generateQueryEmbedding(_text: string): number[] {
  const dim = 768;
  const vec = new Array<number>(dim);
  // Deterministic pseudo-embedding: hash the text bytes into the vector
  let seed = 0;
  for (let i = 0; i < _text.length; i++) {
    seed = ((seed << 5) - seed + _text.charCodeAt(i)) | 0;
  }
  for (let i = 0; i < dim; i++) {
    seed = ((seed * 1103515245 + 12345) & 0x7fffffff);
    vec[i] = (seed / 0x7fffffff) * 2 - 1; // range [-1, 1]
  }
  return vec;
}

export async function chatQuery(req: Request, res: Response): Promise<void> {
  const { message, session_id, language } = req.body;
  const sessionId = session_id ?? crypto.randomUUID();

  // Generate embedding for the user's query and search for similar case documents
  const queryEmbedding = generateQueryEmbedding(message);
  const embeddingLiteral = `[${queryEmbedding.join(",")}]`;

  const embeddingResults = await prisma.$queryRaw<
    Array<{
      case_master_id: number;
      crime_no: string;
      text_chunk: string;
      similarity: number;
    }>
  >`
    SELECT
      cd.case_master_id,
      cd.crime_no,
      cd.text_chunk,
      1 - (cd.embedding <=> ${embeddingLiteral}::vector) AS similarity
    FROM case_documents cd
    ORDER BY cd.embedding <=> ${embeddingLiteral}::vector
    LIMIT 5
  `.catch(() => [] as Array<{ case_master_id: number; crime_no: string; text_chunk: string; similarity: number }>);

  // Also search by crime number if the message looks like one
  const crimeNoMatch = message.match(/\d{18}/);
  let caseContext = "";
  if (crimeNoMatch) {
    const matchedCase = await prisma.caseMaster.findFirst({
      where: { crimeNo: crimeNoMatch[0] },
      select: { briefFacts: true, crimeNo: true, caseNo: true },
    });
    if (matchedCase?.briefFacts) {
      caseContext = `Case ${matchedCase.crimeNo}: ${matchedCase.briefFacts}`;
    }
  }

  const citations = embeddingResults.map((r) => ({
    crime_no: r.crime_no,
    case_master_id: r.case_master_id,
    text_chunk: r.text_chunk,
    similarity: r.similarity,
  }));

  // Build structured RAG prompt using the citation-aware formatter
  const llmMessages = buildRAGPrompt(message, citations);

  const llmResponse = await generateLLMResponse(llmMessages, caseContext || undefined);

  // Persist session and messages
  try {
    await prisma.chatSession.upsert({
      where: { chatSessionId: sessionId },
      create: {
        chatSessionId: sessionId,
        userId: req.user?.userId ?? "anonymous",
        language: language ?? "en",
        title: message.slice(0, 100),
      },
      update: { updatedAt: new Date() },
    });

    await prisma.chatMessage.createMany({
      data: [
        {
          chatSessionId: sessionId,
          role: "user",
          content: message,
        },
        {
          chatSessionId: sessionId,
          role: "assistant",
          content: llmResponse.answer,
          sourceType: citations.length > 0 ? "rag" : "none",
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
      details: { message_preview: message.slice(0, 200), citations_count: citations.length },
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  sendSuccess(res, {
    answer: llmResponse.answer,
    citations,
    source_type: citations.length > 0 ? "rag" : "none",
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
