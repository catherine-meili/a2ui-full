import type { IncomingMessage, ServerResponse } from "http";
import {
  isRunAgentInput,
  simpleBodyToRunAgentInput,
} from "../agui/parseInput.js";
import type { GenerateRequestBody } from "../types.js";
import { readJsonBody, setCorsHeaders } from "../http/util.js";
import { resolveAgentStreamMode, resolveUseSse } from "../http/query.js";
import { executeMockAgentRun } from "./runStream.js";

/**
 * AG-UI agent run：POST body 为 RunAgentInput，响应为 AG-UI 事件的 SSE 流。
 * A2UI 载荷为 name 为 `a2ui.message` 的 CUSTOM 事件。
 */
export async function handleAgentRun(
  req: IncomingMessage,
  res: ServerResponse,
  searchParams: URLSearchParams,
): Promise<void> {
  setCorsHeaders(res);

  const body = await readJsonBody<unknown>(req);
  const delayMs = Number(
    searchParams.get("delayMs") ?? process.env.A2UI_STREAM_DELAY_MS ?? 0,
  );

  let runInput;
  if (isRunAgentInput(body)) {
    runInput = body;
  } else {
    const simple = body as GenerateRequestBody;
    if (!simple?.input?.trim() && !simple?.mockId) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({ error: "需要 RunAgentInput 或 { input, mockId }" }),
      );
      return;
    }
    runInput = simpleBodyToRunAgentInput(simple);
  }

  const useSse = resolveUseSse(searchParams);
  const streamMode = resolveAgentStreamMode(searchParams);
  const randomComposite =
    runInput.forwardedProps?.randomComposite ??
    searchParams.get('randomComposite') === 'true';

  await executeMockAgentRun(res, runInput, {
    delayMs,
    useSse,
    streamMode,
    randomComposite,
    chunkSize: Number(searchParams.get('chunkSize') ?? 48),
  });
}
