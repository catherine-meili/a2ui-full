import {
  createA2uiJsonChunkEvent,
  createA2uiMessageEvent,
  createRunFinished,
  createRunStarted,
  createRunError,
  createStepFinished,
  createStepStarted,
} from '../agui/events.js';
import type { AgUiEvent } from '../agui/types.js';
import type { RunAgentInput } from '../agui/types.js';
import { runAgentInputToGenerateContext } from '../agui/parseInput.js';
import type { AgentGenerateContext } from '../types.js';
import { getLlmStatus } from '../llm/config.js';
import { streamA2uiMessages } from '../llm/openaiA2ui.js';
import { chunkText, messagesToJsonl } from './jsonlProtocol.js';
import { LlmAgent } from './llmAgent.js';

/** 默认真流式（token 级）；A2UI_LLM_STREAM=false 回退整包生成 + JSONL 分片回放 */
function isLlmStreamEnabled(): boolean {
  return process.env.A2UI_LLM_STREAM !== 'false';
}

export interface LlmJsonlChunkStreamOptions {
  delayMs?: number;
  chunkSize?: number;
}

function toAgentContext(
  runInput: RunAgentInput,
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AgentGenerateContext {
  const parsed = runAgentInputToGenerateContext(runInput);
  return {
    sessionId: parsed.sessionId ?? parsed.threadId,
    input: parsed.input,
    images: parsed.images,
    mockId: parsed.mockId,
    lastUserAction,
    messages: parsed.messages,
    currentA2uiDocument: parsed.currentA2uiDocument,
  };
}

/** LLM Agent：生成 A2UI JSON 后以 CUSTOM a2ui.json.chunk 分片流式推送 */
export async function* streamLlmAgentJsonlChunkRun(
  runInput: RunAgentInput,
  options: LlmJsonlChunkStreamOptions = {},
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AsyncGenerator<AgUiEvent> {
  const delayMs = options.delayMs ?? 0;
  const chunkSize = options.chunkSize ?? 48;

  yield createRunStarted(runInput);

  const llmStatus = getLlmStatus();
  if (!llmStatus.configured) {
    yield createRunError(
      'LLM 未配置：请在 .env 中设置 OPENAI_API_KEY、OPENAI_BASE_URL、OPENAI_MODEL（多模态需 vision 模型如 gpt-4o）',
      'LLM_NOT_CONFIGURED',
    );
    return;
  }

  try {
    if (isLlmStreamEnabled()) {
      yield* streamLlmMessages(runInput, lastUserAction);
    } else {
      yield* replayLlmJsonlChunks(runInput, lastUserAction, delayMs, chunkSize);
    }
    yield createRunFinished(runInput);
  } catch (error) {
    yield createRunError(
      error instanceof Error ? error.message : 'LLM A2UI 生成失败',
      'LLM_A2UI_ERROR',
    );
  }
}

/** 真流式：LLM 边生成边逐条推 a2ui.message，与 UI 渲染同步 */
async function* streamLlmMessages(
  runInput: RunAgentInput,
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AsyncGenerator<AgUiEvent> {
  yield createStepStarted('llm.stream.live');

  const context = toAgentContext(runInput, lastUserAction);
  let index = 0;
  for await (const message of streamA2uiMessages({
    input: context.input,
    images: context.images,
    messages: context.messages,
    currentA2uiDocument: context.currentA2uiDocument,
  })) {
    yield createA2uiMessageEvent(message, index);
    index += 1;
  }

  if (index === 0) {
    throw new Error('LLM 流式生成未产生任何 A2UI 协议消息');
  }

  yield createStepFinished('llm.stream.live');
}

/** 回退：等整包生成后再按 JSONL 分片回放（原行为） */
async function* replayLlmJsonlChunks(
  runInput: RunAgentInput,
  lastUserAction: AgentGenerateContext['lastUserAction'] | undefined,
  delayMs: number,
  chunkSize: number,
): AsyncGenerator<AgUiEvent> {
  yield createStepStarted('llm.generate');

  const agent = new LlmAgent();
  const messages = await agent.generate(toAgentContext(runInput, lastUserAction));
  const jsonl = messagesToJsonl(messages);
  const chunks = chunkText(jsonl, chunkSize);

  yield createStepFinished('llm.generate');
  yield createStepStarted('llm.stream.jsonl');

  for (let index = 0; index < chunks.length; index += 1) {
    yield createA2uiJsonChunkEvent(chunks[index]!, index);
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  yield createStepFinished('llm.stream.jsonl');
}
