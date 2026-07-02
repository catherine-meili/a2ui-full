import type { A2UIMessage } from 'a2ui-core';
import { documentToMessages, parseJsonDocumentToMessages } from 'a2ui-core';
import { shouldCreateNewA2uiPage, isAgentBoilerplateMessage } from '../agent/chatMode.js';
import { normalizeA2uiDocument, resolveDocumentSurfaceId } from '../agent/normalizeA2uiDocument.js';
import { buildA2uiAgentSystemPrompt } from '../agent/prompts/a2uiAgentPrompt.js';
import { buildA2uiDocumentSchema, buildA2uiRefineDocumentSchema } from '../agent/prompts/loadSchema.js';
import { requireLlmConfig } from './config.js';
import { iterateOpenAiContentDeltas } from './openaiChat.js';
import { A2uiJsonlStreamParser } from './a2uiJsonlStreamParser.js';
import type { AgUiMessage } from '../agui/types.js';
import { extractPriorChatMessages } from '../agui/parseInput.js';

type OpenAiContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string; detail?: 'auto' | 'low' | 'high' } };

type OpenAiChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | OpenAiContentPart[];
};

export interface GenerateA2uiInput {
  input: string;
  images?: string[];
  messages?: AgUiMessage[];
  currentA2uiDocument?: A2UIMessage;
}

function buildUserContent(input: string, images?: string[]): string | OpenAiContentPart[] {
  const text = input.trim() || '请根据附件图片生成合适的 UI 界面。';
  if (!images?.length) return text;

  const parts: OpenAiContentPart[] = [{ type: 'text', text }];
  for (const url of images) {
    if (!url.trim()) continue;
    parts.push({
      type: 'image_url',
      image_url: { url: url.trim(), detail: 'high' },
    });
  }
  return parts;
}

/** 将 AG-UI 消息转为 OpenAI chat message content（含多模态图片） */
export function agUiMessageToOpenAiContent(message: {
  role: string;
  content: string;
  images?: string[];
}): string | OpenAiContentPart[] {
  if (message.role !== 'user' || !message.images?.length) {
    return message.content.trim();
  }
  return buildUserContent(message.content, message.images);
}

/** 组装 OpenAI chat/completions messages（含多轮历史与当前 UI 文档） */
export function buildA2uiLlmMessages(
  input: GenerateA2uiInput,
  options: { outputMode?: 'document' | 'jsonl' } = {},
): OpenAiChatMessage[] {
  const currentDocument =
    input.currentA2uiDocument && !shouldCreateNewA2uiPage(input.input)
      ? input.currentA2uiDocument
      : undefined;
  const hasCurrentDocument = Boolean(currentDocument);
  const hasImages = Boolean(
    input.images?.length ||
      (input.messages ?? []).some(
        (message) => message.role === 'user' && message.images?.length,
      ),
  );
  const llmMessages: OpenAiChatMessage[] = [
    {
      role: 'system',
      content: buildA2uiAgentSystemPrompt({
        hasCurrentDocument,
        hasImages,
        outputMode: options.outputMode,
      }),
    },
  ];

  // 微调：currentA2uiDocument 已是完整 UI 状态，勿再附带首轮长 prompt 历史，否则易整页重生成
  if (!currentDocument) {
    const allMessages = input.messages ?? [];
    const priorMessages = extractPriorChatMessages(allMessages);

    for (const message of priorMessages) {
      if (message.role !== 'user' && message.role !== 'assistant') continue;
      if (isAgentBoilerplateMessage(message.content)) continue;
      const hasText = message.content.trim().length > 0;
      const hasMessageImages =
        message.role === 'user' && Boolean(message.images?.length);
      if (!hasText && !hasMessageImages) continue;
      llmMessages.push({
        role: message.role,
        content: agUiMessageToOpenAiContent(message),
      });
    }
  }

  if (currentDocument) {
    // 兼容仅支持 system/user/assistant 的 OpenAI 兼容网关（勿用 developer 角色）
    llmMessages.push({
      role: 'user',
      content: `【当前已渲染的 A2UI 文档】请在此基础上按用户最新指令做增量微调，只输出变更部分的 JSON（不要重复完整组件树）：\n${JSON.stringify(currentDocument)}`,
    });
  }

  llmMessages.push({
    role: 'user',
    content: buildUserContent(input.input, input.images),
  });

  return llmMessages;
}

/** 从 LLM 原始文本中提取 JSON 对象 */
export function extractJsonFromLlmText(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('LLM 返回空内容');
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    // continue
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    return JSON.parse(fenceMatch[1].trim());
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1));
  }

  throw new Error('无法从 LLM 响应中解析 JSON');
}

function asA2uiDocument(value: unknown): A2UIMessage {
  if (!value || typeof value !== 'object') {
    throw new Error('LLM 输出不是 JSON 对象');
  }
  const doc = value as A2UIMessage;
  if (!doc.beginRendering && !doc.surfaceUpdate && !doc.dataModelUpdate && !doc.deleteSurface) {
    throw new Error('LLM 输出缺少 A2UI 字段（beginRendering / surfaceUpdate 等）');
  }
  return doc;
}

/** 调用 OpenAI 兼容 API，生成 A2UI 文档并拆成 JSONL 消息列表 */
export async function generateA2uiMessages(
  input: GenerateA2uiInput,
): Promise<A2UIMessage[]> {
  const config = requireLlmConfig();

  const normalizedInput =
    input.currentA2uiDocument && shouldCreateNewA2uiPage(input.input)
      ? { ...input, currentA2uiDocument: undefined }
      : input;

  const useJsonSchema = process.env.A2UI_LLM_JSON_SCHEMA !== 'false';
  const isRefine = Boolean(normalizedInput.currentA2uiDocument);
  const documentSchema = isRefine
    ? buildA2uiRefineDocumentSchema()
    : buildA2uiDocumentSchema();

  const body: Record<string, unknown> = {
    model: config.model,
    messages: buildA2uiLlmMessages(normalizedInput),
    temperature: 0.2,
  };

  if (useJsonSchema) {
    body.response_format = {
      type: 'json_schema',
      json_schema: {
        name: isRefine ? 'a2ui_refine_document' : 'a2ui_document',
        strict: false,
        schema: documentSchema,
      },
    };
  } else {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`A2UI LLM 请求失败 (${response.status}): ${text.slice(0, 800)}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('A2UI LLM 响应没有 content');
  }

  const parsed = extractJsonFromLlmText(content);
  const document = asA2uiDocument(parsed);
  const normalized = normalizeA2uiDocument(document, {
    fallbackSurfaceId: normalizedInput.currentA2uiDocument
      ? resolveDocumentSurfaceId(normalizedInput.currentA2uiDocument)
      : undefined,
  });
  return documentToMessages(normalized);
}

/** 将 LLM 输出的 JSON 字符串转为消息（供流式 token 拼接后解析） */
export function parseA2uiDocumentJson(json: string): A2UIMessage[] {
  const messages = parseJsonDocumentToMessages(json);
  if (messages.length === 0) {
    const document = asA2uiDocument(extractJsonFromLlmText(json));
    return documentToMessages(normalizeA2uiDocument(document));
  }
  return messages;
}

/**
 * 真流式：调用 OpenAI 兼容 stream API，边接收 token 边解析 JSONL，
 * 逐条产出已规范化（补 surfaceId、Button 子节点等）的 A2UI 协议消息。
 */
export async function* streamA2uiMessages(
  input: GenerateA2uiInput,
): AsyncGenerator<A2UIMessage> {
  const config = requireLlmConfig();

  const normalizedInput =
    input.currentA2uiDocument && shouldCreateNewA2uiPage(input.input)
      ? { ...input, currentA2uiDocument: undefined }
      : input;

  const isRefine = Boolean(normalizedInput.currentA2uiDocument);
  let lastSurfaceId = normalizedInput.currentA2uiDocument
    ? resolveDocumentSurfaceId(normalizedInput.currentA2uiDocument)
    : undefined;

  const body = {
    model: config.model,
    messages: buildA2uiLlmMessages(normalizedInput, { outputMode: 'jsonl' }),
    temperature: 0.2,
    stream: true,
  };

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const parser = new A2uiJsonlStreamParser();
  let emitted = 0;

  const normalizeAndTrack = (message: A2UIMessage): A2UIMessage => {
    const normalized = normalizeA2uiDocument(message, {
      fallbackSurfaceId: lastSurfaceId,
    });
    const surfaceId = resolveDocumentSurfaceId(normalized, lastSurfaceId);
    if (surfaceId) lastSurfaceId = surfaceId;
    return normalized;
  };

  for await (const delta of iterateOpenAiContentDeltas(response)) {
    for (const message of parser.push(delta)) {
      emitted += 1;
      yield normalizeAndTrack(message);
    }
  }

  for (const message of parser.flush()) {
    emitted += 1;
    yield normalizeAndTrack(message);
  }

  if (emitted === 0) {
    throw new Error(
      isRefine
        ? 'A2UI LLM 流式响应未产生任何增量协议消息'
        : 'A2UI LLM 流式响应未产生任何协议消息',
    );
  }
}
