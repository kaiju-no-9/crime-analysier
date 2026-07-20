import { env } from "../../config/env.js";

interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface LLMResponse {
  answer: string;
  model: string;
}

export async function generateLLMResponse(
  messages: LLMMessage[],
  context?: string,
): Promise<LLMResponse> {
  const systemPrompt = `You are a crime intelligence assistant for the Karnataka Police. 
You help officers analyze crime data, find patterns, and answer questions about cases.
Always cite specific case numbers or data points when available.
Be concise and factual. Respond in the same language as the query if possible.
${context ? `\nRelevant context:\n${context}` : ""}`;

  const fullMessages: LLMMessage[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  try {
    const res = await fetch(`${env.LLM_ENDPOINT}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        messages: fullMessages,
        temperature: 0.3,
        max_tokens: 2048,
      }),
    });

    if (!res.ok) {
      console.error(`[LLM] Error ${res.status}: ${await res.text()}`);
      return { answer: "LLM service temporarily unavailable.", model: env.LLM_MODEL };
    }

    const data = await res.json() as {
      choices: Array<{ message: { content: string } }>;
      model: string;
    };

    return {
      answer: data.choices[0]?.message?.content ?? "No response generated.",
      model: data.model ?? env.LLM_MODEL,
    };
  } catch (err) {
    console.error("[LLM] Connection error:", err);
    return { answer: "LLM service unavailable. Please try again later.", model: env.LLM_MODEL };
  }
}

export function buildRAGPrompt(
  question: string,
  citations: Array<{ crime_no: string; text_chunk: string; similarity: number }>,
): LLMMessage[] {
  const contextBlock = citations
    .map(
      (c, i) =>
        `[${i + 1}] Crime No: ${c.crime_no} (similarity: ${(c.similarity * 100).toFixed(1)}%)\n${c.text_chunk}`,
    )
    .join("\n\n");

  return [
    {
      role: "user",
      content: `Based on the following case documents, answer the question.\n\nCase Documents:\n${contextBlock}\n\nQuestion: ${question}`,
    },
  ];
}
