import type { IncomingMessage, ServerResponse } from 'http';
import { simpleBodyToRunAgentInput } from '../agui/parseInput.js';
import type { GenerateRequestBody } from '../types.js';
import { readJsonBody, setCorsHeaders } from '../http/util.js';
import { resolveUseSse } from '../http/query.js';
import { executeMockAgentRun } from './runStream.js';

/** 兼容旧接口别名 → AG-UI SSE（body: { input, sessionId?, mockId? }） */
export async function handleGenerate(
  req: IncomingMessage,
  res: ServerResponse,
  searchParams: URLSearchParams,
): Promise<void> {
  setCorsHeaders(res);

  const body = await readJsonBody<GenerateRequestBody>(req);
  if (!body.input?.trim() && !body.mockId) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: '需要 input 或 mockId' }));
    return;
  }

  const runInput = simpleBodyToRunAgentInput(body);
  const delayMs = Number(
    searchParams.get('delayMs') ?? process.env.A2UI_STREAM_DELAY_MS ?? 0,
  );

  const useSse = resolveUseSse(searchParams);
  await executeMockAgentRun(res, runInput, { delayMs, useSse });
}
