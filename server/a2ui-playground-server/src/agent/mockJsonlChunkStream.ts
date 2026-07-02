import { documentToMessages, type A2UIMessage } from 'a2ui-core';
import {
  createA2uiJsonChunkEvent,
  createMockResolvedEvent,
  createRunFinished,
  createRunStarted,
  createStepFinished,
  createStepStarted,
} from '../agui/events.js';
import type { AgUiEvent } from '../agui/types.js';
import type { RunAgentInput } from '../agui/types.js';
import { runAgentInputToGenerateContext } from '../agui/parseInput.js';
import type { AgentGenerateContext } from '../types.js';
import { chunkText, messagesToJsonl } from './jsonlProtocol.js';
import {
  getCatalogEntry,
  loadMockDocument,
  pickMockIdFromInput,
  pickRandomCompositeMockId,
} from './mockCatalog.js';
import { createAgent } from './index.js';

export interface MockJsonlChunkStreamOptions {
  delayMs?: number;
  chunkSize?: number;
  /** 未指定 mockId 时随机复合场景 */
  randomComposite?: boolean;
}

function toAgentContext(
  runInput: RunAgentInput,
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AgentGenerateContext {
  const parsed = runAgentInputToGenerateContext(runInput);
  return {
    sessionId: parsed.sessionId ?? parsed.threadId,
    input: parsed.input,
    mockId: parsed.mockId,
    lastUserAction,
  };
}

function resolveMockId(
  context: AgentGenerateContext,
  options: MockJsonlChunkStreamOptions,
): string {
  if (context.mockId) return context.mockId;
  if (options.randomComposite) return pickRandomCompositeMockId();
  return pickMockIdFromInput(context.input) ?? pickRandomCompositeMockId();
}

async function loadMessagesForMock(mockId: string): Promise<A2UIMessage[]> {
  try {
    const document = loadMockDocument(mockId);
    return documentToMessages(document);
  } catch {
    const agent = createAgent();
    return agent.generate({
      sessionId: 'fallback',
      input: `mock:${mockId}`,
      mockId,
    });
  }
}

/** Mock agent：将整段 JSONL 协议以 CUSTOM a2ui.json.chunk 分片流式推送 */
export async function* streamMockAgentJsonlChunkRun(
  runInput: RunAgentInput,
  options: MockJsonlChunkStreamOptions = {},
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AsyncGenerator<AgUiEvent> {
  const delayMs = options.delayMs ?? 0;
  const chunkSize = options.chunkSize ?? 48;

  yield createRunStarted(runInput);
  yield createStepStarted('mock.resolve');

  const context = toAgentContext(runInput, lastUserAction);
  const mockId = resolveMockId(context, options);
  const catalogEntry = getCatalogEntry(mockId);
  const messages = await loadMessagesForMock(mockId);
  const jsonl = messagesToJsonl(messages);
  const chunks = chunkText(jsonl, chunkSize);

  yield createMockResolvedEvent(mockId, catalogEntry?.label);
  yield createStepFinished('mock.resolve');
  yield createStepStarted('mock.stream.jsonl');

  for (let index = 0; index < chunks.length; index += 1) {
    yield createA2uiJsonChunkEvent(chunks[index]!, index);
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  yield createStepFinished('mock.stream.jsonl');
  yield createRunFinished(runInput);
}
