import { readAgUiSseEvents, type AgUiEventBase } from './aguiClient';

export const LLM_TEXT_DELTA_CUSTOM_NAME = 'llm.text.delta';

export interface LlmStatusResponse {
  configured: boolean;
  provider: 'openai-compatible';
  model: string | null;
  baseUrl: string | null;
  supportsVision?: boolean;
}

export interface LlmChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmChatStreamCallbacks {
  onRunStarted?: () => void;
  onDelta?: (delta: string) => void;
  onRunFinished?: () => void;
  onRunError?: (message: string) => void;
}

export async function fetchLlmStatus(): Promise<LlmStatusResponse> {
  let response: Response;
  try {
    response = await fetch('/api/v1/llm/status');
  } catch {
    throw new Error(
      '无法连接 LLM 服务：请确认 pnpm dev 已启动（server 8787 + web 3000）',
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      detail = await response.text();
    } catch {
      // ignore
    }
    throw new Error(
      `LLM status 请求失败 (${response.status})${detail ? `: ${detail.slice(0, 200)}` : ''}`,
    );
  }
  return (await response.json()) as LlmStatusResponse;
}

/** 发送前刷新 LLM 状态，避免页面加载时 status 请求失败导致误判 */
export async function ensureLlmConfigured(): Promise<LlmStatusResponse> {
  try {
    const status = await fetchLlmStatus();
    if (!status.configured) {
      throw new Error(
        '服务端未配置 LLM：请在仓库根目录 .env 中设置 OPENAI_API_KEY（及 OPENAI_BASE_URL、OPENAI_MODEL）后重启 pnpm dev',
      );
    }
    return status;
  } catch (error) {
    if (error instanceof Error && error.message.includes('服务端未配置')) {
      throw error;
    }
    throw new Error(
      '无法连接 LLM 服务：请确认 pnpm dev 已启动且 server 监听 8787（前端 /api 代理到该端口）',
    );
  }
}

export interface ConsumeLlmChatSseOptions {
  messages: LlmChatMessage[];
  threadId: string;
  signal?: AbortSignal;
}

/** POST /api/v1/chat — 纯文本 LLM 对话 SSE */
export async function consumeLlmChatSse(
  options: ConsumeLlmChatSseOptions,
  callbacks: LlmChatStreamCallbacks = {},
): Promise<void> {
  const response = await fetch('/api/v1/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    signal: options.signal,
    body: JSON.stringify({
      threadId: options.threadId,
      runId: crypto.randomUUID(),
      messages: options.messages,
      forwardedProps: { sessionId: options.threadId },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`/api/v1/chat 失败 (${response.status}): ${text}`);
  }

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
      callbacks.onRunFinished?.();
      continue;
    }
    if (event.type !== 'CUSTOM' || event.name !== LLM_TEXT_DELTA_CUSTOM_NAME) {
      continue;
    }

    const value = event.value as { delta?: string } | undefined;
    if (value?.delta) {
      callbacks.onDelta?.(value.delta);
    }
  }
}
