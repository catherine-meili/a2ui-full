import type { AgUiMessage } from "../agui/types.js";
import { requireLlmConfig } from "./config.js";

export interface OpenAiChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const DEFAULT_SYSTEM_PROMPT =
  "You are a helpful assistant. Reply concisely in the same language as the user.";

function toOpenAiMessages(messages: AgUiMessage[]): OpenAiChatMessage[] {
  const result: OpenAiChatMessage[] = [
    { role: "system", content: DEFAULT_SYSTEM_PROMPT },
  ];

  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") continue;
    const content = message.content.trim();
    if (!content) continue;
    result.push({ role: message.role, content });
  }

  return result;
}

/** 解析 chat/completions 流式响应体，逐个产出 content delta（供 A2UI / 纯文本共用） */
export async function* iterateOpenAiContentDeltas(
  response: Response,
): AsyncGenerator<string> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LLM 请求失败 (${response.status}): ${text.slice(0, 500)}`);
  }

  if (!response.body) {
    throw new Error("LLM 响应没有 body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    pending += decoder.decode(value, { stream: true });

    let boundary = pending.indexOf("\n");
    while (boundary >= 0) {
      const line = pending.slice(0, boundary).trim();
      pending = pending.slice(boundary + 1);

      if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (payload && payload !== "[DONE]") {
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) yield delta;
          } catch {
            // 忽略非 JSON 行
          }
        }
      }

      boundary = pending.indexOf("\n");
    }
  }
}

/** 调用 OpenAI 兼容 /chat/completions，流式返回文本 delta */
export async function* streamOpenAiChat(
  messages: AgUiMessage[],
): AsyncGenerator<string> {
  const config = requireLlmConfig();
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: toOpenAiMessages(messages),
      stream: true,
    }),
  });

  yield* iterateOpenAiContentDeltas(response);
}
