import type { ServerResponse } from 'http';
import { getOrCreateSession, updateSession } from '../cache/session.js';
import {
  encodeAgUiSseLine,
  initAgUiSseResponse,
  streamAgUiEvents,
} from '../agui/sse.js';
import { createRunError } from '../agui/events.js';
import { streamLlmAgentJsonlChunkRun } from '../agent/llmJsonlChunkStream.js';
import type { RunAgentInput } from '../agui/types.js';

export interface ExecuteA2uiAgentRunOptions {
  delayMs: number;
  chunkSize?: number;
}

/**
 * A2UI Agent 专用执行器：仅用于 POST /api/agent。
 * 使用中文 A2UI 系统提示词 + 多模态 LLM 生成 JSONL 分片流。
 */
export async function executeA2uiAgentRun(
  res: ServerResponse,
  runInput: RunAgentInput,
  options: ExecuteA2uiAgentRunOptions,
): Promise<void> {
  const session = getOrCreateSession(
    runInput.forwardedProps?.sessionId ?? runInput.threadId,
  );
  updateSession(session.id, {
    lastInput: runInput.messages.at(-1)?.content,
  });

  try {
    initAgUiSseResponse(res, {
      'X-Session-Id': session.id,
      'X-Thread-Id': runInput.threadId,
      'X-Run-Id': runInput.runId,
      'X-Agent-Mode': 'a2ui-llm',
    });
    await streamAgUiEvents(
      res,
      streamLlmAgentJsonlChunkRun(
        runInput,
        { delayMs: options.delayMs, chunkSize: options.chunkSize },
        session.lastUserAction,
      ),
    );
  } catch (error) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: error instanceof Error ? error.message : 'A2UI Agent 流式传输失败',
        }),
      );
      return;
    }
    res.write(
      encodeAgUiSseLine(
        createRunError(
          error instanceof Error ? error.message : 'A2UI Agent 流式传输失败',
        ),
      ),
    );
    res.end();
  }
}
