import type { IncomingMessage, ServerResponse } from 'http';
import { getOrCreateSession, updateSession } from '../cache/session.js';
import type { ClientEventBody } from '../types.js';
import { readJsonBody, setCorsHeaders } from '../http/util.js';
import { resolveStreamFollowUp } from '../http/query.js';
import { executeMockAgentRun } from './runStream.js';
import { simpleBodyToRunAgentInput } from '../agui/parseInput.js';

/**
 * 客户端 → 服务端 userAction。带 ?stream=true 时以 AG-UI SSE 响应（mock 后续 UI）。
 */
export async function handleClientEvent(
  req: IncomingMessage,
  res: ServerResponse,
  searchParams: URLSearchParams,
): Promise<void> {
  setCorsHeaders(res);

  const body = await readJsonBody<ClientEventBody>(req);
  const session = getOrCreateSession(body.sessionId);

  if (body.userAction) {
    updateSession(session.id, { lastUserAction: body.userAction });
  }

  const streamFollowUp = resolveStreamFollowUp(searchParams);

  if (!streamFollowUp) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        sessionId: session.id,
        received: body.userAction ? 'userAction' : body.error ? 'error' : '未知',
      }),
    );
    return;
  }

  const runInput = simpleBodyToRunAgentInput({
    input: body.userAction
      ? `userAction:${body.userAction.name}`
      : '客户端事件',
    sessionId: session.id,
    mockId: searchParams.get('mockId') ?? undefined,
  });

  const delayMs = Number(searchParams.get('delayMs') ?? 0);
  await executeMockAgentRun(res, runInput, {
    delayMs,
    useSse: resolveStreamFollowUp(searchParams),
  });
}
