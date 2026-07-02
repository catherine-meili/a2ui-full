import type { IncomingMessage, ServerResponse } from 'http';
import {
  extractLastUserImages,
  extractLastUserText,
  isRunAgentInput,
  simpleBodyToRunAgentInput,
} from '../agui/parseInput.js';
import type { AgUiMessage } from '../agui/types.js';
import type { GenerateRequestBody } from '../types.js';
import { readJsonBody, setCorsHeaders } from '../http/util.js';
import { executeA2uiAgentRun } from './a2uiAgentRun.js';
import { executeMockAgentRun } from './runStream.js';

function hasLastUserContent(messages: AgUiMessage[]): boolean {
  const text = extractLastUserText(messages);
  if (text) return true;
  const images = extractLastUserImages(messages);
  return !!images?.length;
}

/**
 * A2UI Agent 对话：POST /api/agent、POST /api/v1/agent
 * - 无 mockId：LLM 多模态 A2UI Agent（中文系统提示词）
 * - 有 mockId：mock 场景（开发调试）
 */
export async function handleAgentChat(
  req: IncomingMessage,
  res: ServerResponse,
  searchParams: URLSearchParams,
): Promise<void> {
  setCorsHeaders(res);

  const body = await readJsonBody<unknown>(req);
  const delayMs = Number(
    searchParams.get('delayMs') ?? process.env.A2UI_STREAM_DELAY_MS ?? 24,
  );
  const chunkSize = Number(searchParams.get('chunkSize') ?? 48);

  let runInput;
  if (isRunAgentInput(body)) {
    runInput = body;
    if (!runInput.forwardedProps?.mockId && !hasLastUserContent(runInput.messages)) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '需要用户文本或图片' }));
      return;
    }
  } else {
    const simple = body as GenerateRequestBody;
    if (!simple?.input?.trim() && !simple?.mockId) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: '需要 RunAgentInput 或 { input }' }));
      return;
    }
    runInput = simpleBodyToRunAgentInput(simple);
  }

  const mockId = runInput.forwardedProps?.mockId;
  if (mockId) {
    await executeMockAgentRun(res, runInput, {
      delayMs,
      useSse: true,
      streamMode: 'jsonl-chunk',
      randomComposite: false,
      chunkSize,
    });
    return;
  }

  await executeA2uiAgentRun(res, runInput, { delayMs, chunkSize });
}
