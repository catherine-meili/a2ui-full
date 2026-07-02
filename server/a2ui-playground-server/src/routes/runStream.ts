import type { ServerResponse } from "http";
import { getOrCreateSession, updateSession } from "../cache/session.js";
import {
  initAgUiSseResponse,
  streamAgUiEvents,
  encodeAgUiSseLine,
} from "../agui/sse.js";
import { createRunError } from "../agui/events.js";
import { streamMockAgentJsonlChunkRun } from "../agent/mockJsonlChunkStream.js";
import { streamMockAgentRun } from "../agent/mockStream.js";
import type { AgentStreamMode, AgUiEvent } from "../agui/types.js";
import type { RunAgentInput } from "../agui/types.js";
import type { UserActionPayload } from "../types.js";

function createMockEventStream(
  runInput: RunAgentInput,
  options: {
    delayMs: number;
    streamMode: AgentStreamMode;
    randomComposite?: boolean;
    chunkSize?: number;
  },
  lastUserAction?: UserActionPayload,
): AsyncGenerator<AgUiEvent> {
  if (options.streamMode === 'jsonl-chunk') {
    return streamMockAgentJsonlChunkRun(
      runInput,
      {
        delayMs: options.delayMs,
        randomComposite: options.randomComposite,
        chunkSize: options.chunkSize,
      },
      lastUserAction,
    );
  }
  return streamMockAgentRun(runInput, { delayMs: options.delayMs }, lastUserAction);
}

async function collectMockAgentEvents(
  runInput: RunAgentInput,
  options: {
    delayMs: number;
    streamMode: AgentStreamMode;
    randomComposite?: boolean;
    chunkSize?: number;
  },
  lastUserAction?: UserActionPayload,
): Promise<AgUiEvent[]> {
  const events: AgUiEvent[] = [];
  for await (const event of createMockEventStream(
    runInput,
    options,
    lastUserAction,
  )) {
    events.push(event);
  }
  return events;
}

export interface ExecuteMockAgentRunOptions {
  delayMs: number;
  useSse: boolean;
  streamMode?: AgentStreamMode;
  randomComposite?: boolean;
  chunkSize?: number;
}

export async function executeMockAgentRun(
  res: ServerResponse,
  runInput: RunAgentInput,
  options: ExecuteMockAgentRunOptions,
): Promise<void> {
  const streamMode = options.streamMode ?? 'message';
  const streamOpts = {
    delayMs: options.delayMs,
    streamMode,
    randomComposite: options.randomComposite,
    chunkSize: options.chunkSize,
  };
  const session = getOrCreateSession(
    runInput.forwardedProps?.sessionId ?? runInput.threadId,
  );
  updateSession(session.id, {
    lastInput: runInput.messages.at(-1)?.content,
  });

  try {
    if (options.useSse) {
      initAgUiSseResponse(res, {
        "X-Session-Id": session.id,
        "X-Thread-Id": runInput.threadId,
        "X-Run-Id": runInput.runId,
      });
      await streamAgUiEvents(
        res,
        createMockEventStream(runInput, streamOpts, session.lastUserAction),
      );
      return;
    }

    const events = await collectMockAgentEvents(
      runInput,
      streamOpts,
      session.lastUserAction,
    );
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        sessionId: session.id,
        threadId: runInput.threadId,
        runId: runInput.runId,
        protocol: "AG-UI",
        transport: "json",
        events,
      }),
    );
  } catch (error) {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: error instanceof Error ? error.message : "流式传输失败",
        }),
      );
      return;
    }
    res.write(
      encodeAgUiSseLine(
        createRunError(error instanceof Error ? error.message : "流式传输失败"),
      ),
    );
    res.end();
  }
}
