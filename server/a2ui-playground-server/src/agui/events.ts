import type { A2UIMessage } from 'a2ui-core';
import {
  A2UI_JSON_CHUNK_CUSTOM_NAME,
  A2UI_MESSAGE_CUSTOM_NAME,
  AgUiEventType,
  type AgUiEvent,
  type A2uiJsonChunkCustomValue,
  type A2uiMessageCustomValue,
  type RunAgentInput,
  type RunFinishedEvent,
  type RunStartedEvent,
} from './types.js';

export function nowTimestamp(): number {
  return Date.now();
}

export function createRunStarted(input: RunAgentInput): RunStartedEvent {
  return {
    type: AgUiEventType.RUN_STARTED,
    timestamp: nowTimestamp(),
    threadId: input.threadId,
    runId: input.runId,
    parentRunId: input.parentRunId,
  };
}

export function createRunFinished(input: RunAgentInput): RunFinishedEvent {
  return {
    type: AgUiEventType.RUN_FINISHED,
    timestamp: nowTimestamp(),
    threadId: input.threadId,
    runId: input.runId,
  };
}

export function createRunError(message: string, code?: string): AgUiEvent {
  return {
    type: AgUiEventType.RUN_ERROR,
    timestamp: nowTimestamp(),
    message,
    code,
  };
}

export function createStepStarted(stepName: string): AgUiEvent {
  return {
    type: AgUiEventType.STEP_STARTED,
    timestamp: nowTimestamp(),
    stepName,
  };
}

export function createStepFinished(stepName: string): AgUiEvent {
  return {
    type: AgUiEventType.STEP_FINISHED,
    timestamp: nowTimestamp(),
    stepName,
  };
}

export function createA2uiMessageEvent(
  message: A2UIMessage,
  index: number,
): AgUiEvent {
  const value: A2uiMessageCustomValue = { index, message };
  return {
    type: AgUiEventType.CUSTOM,
    timestamp: nowTimestamp(),
    name: A2UI_MESSAGE_CUSTOM_NAME,
    value,
  };
}

export function createA2uiJsonChunkEvent(
  chunk: string,
  index: number,
): AgUiEvent {
  const value: A2uiJsonChunkCustomValue = { index, chunk };
  return {
    type: AgUiEventType.CUSTOM,
    timestamp: nowTimestamp(),
    name: A2UI_JSON_CHUNK_CUSTOM_NAME,
    value,
  };
}

/** 告知客户端本轮使用的 mock 场景 */
export function createMockResolvedEvent(mockId: string, label?: string): AgUiEvent {
  return {
    type: AgUiEventType.CUSTOM,
    timestamp: nowTimestamp(),
    name: 'a2ui.mock.resolved',
    value: { mockId, label },
  };
}
