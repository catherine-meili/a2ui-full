import type { A2UIMessage } from 'a2ui-core';
import {
  createA2uiMessageEvent,
  createRunFinished,
  createRunStarted,
  createStepFinished,
  createStepStarted,
} from '../agui/events.js';
import type { AgUiEvent } from '../agui/types.js';
import type { RunAgentInput } from '../agui/types.js';
import { runAgentInputToGenerateContext } from '../agui/parseInput.js';
import type { AgentGenerateContext } from '../types.js';
import { createAgent } from './index.js';

export interface MockStreamOptions {
  delayMs?: number;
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

/** Mock agent 的 AG-UI 事件流：RUN_* 生命周期 + 每条协议行对应 CUSTOM a2ui.message */
export async function* streamMockAgentRun(
  runInput: RunAgentInput,
  options: MockStreamOptions = {},
  lastUserAction?: AgentGenerateContext['lastUserAction'],
): AsyncGenerator<AgUiEvent> {
  const delayMs = options.delayMs ?? 0;

  yield createRunStarted(runInput);
  yield createStepStarted('mock.resolve');

  const agent = createAgent();
  const messages: A2UIMessage[] = await agent.generate(
    toAgentContext(runInput, lastUserAction),
  );

  yield createStepFinished('mock.resolve');
  yield createStepStarted('mock.stream');

  for (let index = 0; index < messages.length; index += 1) {
    yield createA2uiMessageEvent(messages[index], index);
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  yield createStepFinished('mock.stream');
  yield createRunFinished(runInput);
}
