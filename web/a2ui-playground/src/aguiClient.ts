import {
  JsonStreamBuffer,
  a2uiParser,
  documentToMessages,
  mergeA2uiDocuments,
  mergeMessagesToDocument,
  type A2UIMessage,
} from 'a2ui-core';
import { getPlaygroundA2uiClientCapabilities } from './a2ui/playgroundCatalog';
import {
  markAllHydrateNodesMounted,
} from './stream/jsonlChunkPlayer';
import {
  AGENT_STREAM_CHUNK_DELAY_MS,
  AGENT_STREAM_CHUNK_SIZE,
} from './playground/constants';

export const A2UI_MESSAGE_CUSTOM_NAME = 'a2ui.message';
export const A2UI_JSON_CHUNK_CUSTOM_NAME = 'a2ui.json.chunk';
export const A2UI_MOCK_RESOLVED_NAME = 'a2ui.mock.resolved';

export interface AgUiEventBase {
  type: string;
  name?: string;
  value?: unknown;
}

export interface AgUiJsonRunResponse {
  sessionId: string;
  threadId: string;
  runId: string;
  protocol: string;
  transport: 'json';
  events: AgUiEventBase[];
}

interface A2uiMessageCustomValue {
  index: number;
  message: A2UIMessage;
}

interface A2uiJsonChunkCustomValue {
  index: number;
  chunk: string;
}

export interface MockResolvedValue {
  mockId: string;
  label?: string;
}

export interface AgentSseStreamCallbacks {
  onRunStarted?: () => void;
  onMockResolved?: (value: MockResolvedValue) => void;
  onChunk?: (index: number) => void;
  onTreeUpdate?: () => void;
  /** 开始按 JSONL 消息增量渲染（首个 surface 组件到达） */
  onStreamRenderStarted?: () => void;
  /** SSE 流解析完毕，返回本次收到的全部 A2UI 协议消息 */
  onProtocolMessages?: (messages: A2UIMessage[]) => void;
  onRunFinished?: () => void;
  onRunError?: (message: string) => void;
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function reparseDocumentFromMessagesAnimated(
  messages: A2UIMessage[],
  callbacks: AgentSseStreamCallbacks,
): Promise<void> {
  a2uiParser.resetForNewDocument();
  for (const message of messages) {
    a2uiParser.parseMessage(message);
    notifyTreeUpdate(callbacks);
    await yieldToUi();
  }
}

function notifyTreeUpdate(callbacks: AgentSseStreamCallbacks): void {
  callbacks.onTreeUpdate?.();
}

/** 解析 SSE 文本块中的 data: 行 */
export async function* readAgUiSseEvents(
  response: Response,
): AsyncGenerator<AgUiEventBase> {
  if (!response.body) {
    throw new Error('SSE 响应没有 body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });

    let boundary = pending.indexOf('\n\n');
    while (boundary >= 0) {
      const block = pending.slice(0, boundary);
      pending = pending.slice(boundary + 2);
      for (const line of block.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload) continue;
        try {
          yield JSON.parse(payload) as AgUiEventBase;
        } catch {
          // 忽略非 JSON 行
        }
      }
      boundary = pending.indexOf('\n\n');
    }
  }

  const tail = pending.trim();
  if (tail.startsWith('data:')) {
    const payload = tail.slice(5).trim();
    if (payload) {
      try {
        yield JSON.parse(payload) as AgUiEventBase;
      } catch {
        // ignore
      }
    }
  }
}

/** 从 AG-UI JSON 批量响应中按 index 取出 a2ui.message */
export function extractA2uiMessagesInOrder(
  events: AgUiEventBase[],
): A2UIMessage[] {
  const pairs: { index: number; message: A2UIMessage }[] = [];

  for (const event of events) {
    if (event.type !== 'CUSTOM' || event.name !== A2UI_MESSAGE_CUSTOM_NAME) {
      continue;
    }
    const value = event.value as A2uiMessageCustomValue | undefined;
    if (value?.message != null) {
      pairs.push({
        index: value.index ?? pairs.length,
        message: value.message,
      });
    }
  }

  pairs.sort((a, b) => a.index - b.index);
  return pairs.map((p) => p.message);
}

export interface FetchAgentRunJsonOptions {
  mockId: string;
  input?: string;
  sessionId?: string;
  delayMs?: number;
}

/** POST /api/v1/agent/run?sse=false — 非流式 AG-UI JSON */
export async function fetchAgentRunJson(
  options: FetchAgentRunJsonOptions,
): Promise<AgUiJsonRunResponse> {
  const params = new URLSearchParams({
    sse: 'false',
    delayMs: String(options.delayMs ?? 0),
  });

  const response = await fetch(`/api/v1/agent/run?${params}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      threadId: options.sessionId ?? crypto.randomUUID(),
      runId: crypto.randomUUID(),
      messages: [
        {
          role: 'user',
          content: options.input ?? `加载 mock: ${options.mockId}`,
        },
      ],
      forwardedProps: {
        mockId: options.mockId,
        sessionId: options.sessionId,
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`agent/run sse=false failed (${response.status}): ${text}`);
  }

  return (await response.json()) as AgUiJsonRunResponse;
}

export interface FetchAgentChatSseOptions {
  input: string;
  threadId: string;
  sessionId?: string;
  mockId?: string;
  images?: string[];
  signal?: AbortSignal;
  /** 多轮对话：完整 messages（末条为当前 user） */
  messages?: Array<{
    role: 'user' | 'assistant';
    content: string;
    images?: string[];
  }>;
  /** 多轮微调：当前已渲染的 A2UI 文档 */
  currentA2uiDocument?: A2UIMessage;
}

function buildAgentRunBody(options: FetchAgentChatSseOptions, extraProps?: Record<string, unknown>) {
  const messages =
    options.messages && options.messages.length > 0
      ? options.messages
      : [
          {
            role: 'user' as const,
            content: options.input,
            images: options.images?.length ? options.images : undefined,
          },
        ];

  return {
    threadId: options.threadId,
    runId: crypto.randomUUID(),
    messages,
    forwardedProps: {
      sessionId: options.sessionId ?? options.threadId,
      mockId: options.mockId,
      currentA2uiDocument: options.currentA2uiDocument,
      a2uiClientCapabilities: getPlaygroundA2uiClientCapabilities(),
      ...extraProps,
    },
  };
}

export interface AgentSseStreamOptions {
  /** create：首屏生成；refine：基于已有 surface 增量更新 */
  mode?: 'create' | 'refine';
  /** refine 模式下用于合并快照的基准文档 */
  baseDocument?: A2UIMessage;
}

async function consumeAgUiJsonlSse(
  response: Response,
  callbacks: AgentSseStreamCallbacks,
  streamOptions: AgentSseStreamOptions = {},
): Promise<void> {
  const buffer = new JsonStreamBuffer({ mode: 'jsonl' });
  const collectedMessages: A2UIMessage[] = [];
  const isRefine = streamOptions.mode === 'refine';

  if (isRefine) {
    a2uiParser.resetStreamBuffer();
  }

  const ingestMessages = async (messages: A2UIMessage[]) => {
    for (const message of messages) {
      if (
        isRefine &&
        streamOptions.baseDocument?.beginRendering?.surfaceId &&
        message.beginRendering &&
        message.beginRendering.surfaceId !==
          streamOptions.baseDocument.beginRendering.surfaceId
      ) {
        a2uiParser.resetForNewDocument();
      }

      collectedMessages.push(message);
      a2uiParser.parseMessage(message);
      if (message.surfaceUpdate?.components?.length) {
        callbacks.onStreamRenderStarted?.();
      }
      notifyTreeUpdate(callbacks);
      await yieldToUi();
    }
  };

  for await (const event of readAgUiSseEvents(response)) {
    if (event.type === 'RUN_STARTED') {
      callbacks.onRunStarted?.();
      continue;
    }
    if (event.type === 'RUN_ERROR') {
      const errEvent = event as AgUiEventBase & { message?: string };
      callbacks.onRunError?.(errEvent.message ?? 'RUN_ERROR');
      return;
    }
    if (event.type === 'RUN_FINISHED') {
      await ingestMessages(buffer.flush());

      if (isRefine && streamOptions.baseDocument && collectedMessages.length > 0) {
        const deltaDoc = mergeMessagesToDocument(collectedMessages);
        const merged = mergeA2uiDocuments(streamOptions.baseDocument, deltaDoc);
        const mergedMessages = documentToMessages(merged);
        await reparseDocumentFromMessagesAnimated(mergedMessages, callbacks);
        markAllHydrateNodesMounted();
        notifyTreeUpdate(callbacks);
        callbacks.onProtocolMessages?.(mergedMessages);
      } else {
        markAllHydrateNodesMounted();
        notifyTreeUpdate(callbacks);
        if (collectedMessages.length > 0) {
          callbacks.onProtocolMessages?.(collectedMessages);
        }
      }
      callbacks.onRunFinished?.();
      continue;
    }
    if (event.type !== 'CUSTOM') continue;

    if (event.name === A2UI_MOCK_RESOLVED_NAME) {
      callbacks.onMockResolved?.(event.value as MockResolvedValue);
      continue;
    }

    if (event.name === A2UI_MESSAGE_CUSTOM_NAME) {
      const value = event.value as A2uiMessageCustomValue | undefined;
      if (!value?.message) continue;
      await ingestMessages([value.message]);
      callbacks.onChunk?.(value.index);
      continue;
    }

    if (event.name === A2UI_JSON_CHUNK_CUSTOM_NAME) {
      const value = event.value as A2uiJsonChunkCustomValue | undefined;
      if (!value?.chunk) continue;
      await ingestMessages(buffer.append(value.chunk));
      callbacks.onChunk?.(value.index);
    }
  }
}

/** 消费 AG-UI SSE 响应（agent/run、events 等共用） */
export async function consumeAgUiSseResponse(
  response: Response,
  callbacks: AgentSseStreamCallbacks = {},
  streamOptions: AgentSseStreamOptions = {},
): Promise<void> {
  return consumeAgUiJsonlSse(response, callbacks, streamOptions);
}

/**
 * POST /api/agent — A2UI LLM Agent（中文系统提示词）· SSE + a2ui.json.chunk
 */
export async function consumeAgentChatSse(
  options: FetchAgentChatSseOptions,
  callbacks: AgentSseStreamCallbacks = {},
  streamOptions: AgentSseStreamOptions = {},
): Promise<void> {
  const params = new URLSearchParams({
    delayMs: String(AGENT_STREAM_CHUNK_DELAY_MS),
    chunkSize: String(AGENT_STREAM_CHUNK_SIZE),
  });

  const response = await fetch(`/api/agent?${params}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    signal: options.signal,
    body: JSON.stringify(buildAgentRunBody(options)),
  });

  console.info('[aguiClient] POST /api/agent', response.status);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`/api/agent 失败 (${response.status}): ${text}`);
  }

  await consumeAgUiJsonlSse(response, callbacks, streamOptions);
}

/**
 * POST /api/v1/agent/run — Mock 场景 · SSE + a2ui.json.chunk
 */
export async function consumeAgentRunSse(
  options: FetchAgentChatSseOptions,
  callbacks: AgentSseStreamCallbacks = {},
): Promise<void> {
  const params = new URLSearchParams({
    delayMs: String(AGENT_STREAM_CHUNK_DELAY_MS),
    chunkSize: String(AGENT_STREAM_CHUNK_SIZE),
    stream: 'jsonl-chunk',
    randomComposite: 'true',
  });

  const response = await fetch(`/api/v1/agent/run?${params}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    signal: options.signal,
    body: JSON.stringify(buildAgentRunBody(options, { randomComposite: true })),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`/api/v1/agent/run 失败 (${response.status}): ${text}`);
  }

  await consumeAgUiJsonlSse(response, callbacks);
}
