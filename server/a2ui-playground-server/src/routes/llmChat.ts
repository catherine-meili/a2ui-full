import type { IncomingMessage, ServerResponse } from 'http';
import { randomUUID } from 'crypto';
import {
  createRunError,
  createRunFinished,
  createRunStarted,
} from '../agui/events.js';
import { encodeAgUiSseLine, initAgUiSseResponse } from '../agui/sse.js';
import { isRunAgentInput } from '../agui/parseInput.js';
import type { AgUiMessage, RunAgentInput } from '../agui/types.js';
import { AgUiEventType } from '../agui/types.js';
import { readJsonBody, setCorsHeaders } from '../http/util.js';
import { getLlmStatus } from '../llm/config.js';
import { streamOpenAiChat } from '../llm/openaiChat.js';
import type { GenerateRequestBody } from '../types.js';

export const LLM_TEXT_DELTA_CUSTOM_NAME = 'llm.text.delta';

interface LlmTextDeltaValue {
  delta: string;
  index: number;
}

function simpleBodyToChatInput(body: GenerateRequestBody): RunAgentInput {
  const threadId = body.sessionId ?? randomUUID();
  return {
    threadId,
    runId: randomUUID(),
    messages: [{ role: 'user', content: body.input ?? '' }],
    forwardedProps: { sessionId: threadId },
  };
}

async function* streamLlmChatEvents(
  runInput: RunAgentInput,
): AsyncGenerator<ReturnType<typeof createRunStarted> | ReturnType<typeof createRunFinished> | ReturnType<typeof createRunError> | { type: typeof AgUiEventType.CUSTOM; timestamp: number; name: string; value: LlmTextDeltaValue }> {
  yield createRunStarted(runInput);

  try {
    let index = 0;
    for await (const delta of streamOpenAiChat(runInput.messages)) {
      yield {
        type: AgUiEventType.CUSTOM,
        timestamp: Date.now(),
        name: LLM_TEXT_DELTA_CUSTOM_NAME,
        value: { delta, index: index++ },
      };
    }
    yield createRunFinished(runInput);
  } catch (error) {
    yield createRunError(
      error instanceof Error ? error.message : 'LLM 对话失败',
      'LLM_ERROR',
    );
  }
}

/**
 * 纯文本 LLM 对话：POST /api/v1/chat
 * SSE + CUSTOM llm.text.delta（不含 A2UI 协议）
 */
export async function handleLlmChat(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  setCorsHeaders(res);

  const status = getLlmStatus();
  if (!status.configured) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: 'LLM 未配置',
        hint: '在 .env 中设置 OPENAI_API_KEY、OPENAI_BASE_URL、OPENAI_MODEL',
      }),
    );
    return;
  }

  const body = await readJsonBody<unknown>(req);
  let runInput: RunAgentInput;

  if (isRunAgentInput(body)) {
    runInput = body;
  } else if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    const messages = record.messages;
    const input = typeof record.input === 'string' ? record.input : '';

    if (Array.isArray(messages)) {
      const threadId =
        typeof record.sessionId === 'string' ? record.sessionId : randomUUID();
      runInput = {
        threadId,
        runId: randomUUID(),
        messages: messages as AgUiMessage[],
        forwardedProps: { sessionId: threadId },
      };
    } else if (input.trim()) {
      runInput = simpleBodyToChatInput({
        input,
        sessionId:
          typeof record.sessionId === 'string' ? record.sessionId : undefined,
      });
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '需要 RunAgentInput 或 { input / messages }' }));
      return;
    }
  } else {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: '需要 RunAgentInput 或 { input / messages }' }));
    return;
  }

  initAgUiSseResponse(res, {
    'X-Thread-Id': runInput.threadId,
    'X-Run-Id': runInput.runId,
    'X-LLM-Model': status.model ?? '',
  });

  for await (const event of streamLlmChatEvents(runInput)) {
    res.write(encodeAgUiSseLine(event));
  }
  res.end();
}

export function handleLlmStatus(_req: IncomingMessage, res: ServerResponse): void {
  try {
    setCorsHeaders(res);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getLlmStatus()));
  } catch (error) {
    setCorsHeaders(res);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'LLM status 失败',
        configured: false,
        provider: 'openai-compatible',
        model: null,
        baseUrl: null,
      }),
    );
  }
}
