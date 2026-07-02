import type { A2UIMessage } from 'a2ui-core';

/** AG-UI（Agent User Interaction Protocol）事件类型常量 */
export const AgUiEventType = {
  RUN_STARTED: 'RUN_STARTED',
  RUN_FINISHED: 'RUN_FINISHED',
  RUN_ERROR: 'RUN_ERROR',
  STEP_STARTED: 'STEP_STARTED',
  STEP_FINISHED: 'STEP_FINISHED',
  CUSTOM: 'CUSTOM',
  RAW: 'RAW',
} as const;

export type AgUiEventTypeName = (typeof AgUiEventType)[keyof typeof AgUiEventType];

export interface AgUiEventBase {
  type: AgUiEventTypeName | string;
  timestamp?: number;
}

export interface RunStartedEvent extends AgUiEventBase {
  type: typeof AgUiEventType.RUN_STARTED;
  threadId: string;
  runId: string;
  parentRunId?: string;
}

export interface RunFinishedEvent extends AgUiEventBase {
  type: typeof AgUiEventType.RUN_FINISHED;
  threadId: string;
  runId: string;
}

export interface RunErrorEvent extends AgUiEventBase {
  type: typeof AgUiEventType.RUN_ERROR;
  message: string;
  code?: string;
}

export interface StepStartedEvent extends AgUiEventBase {
  type: typeof AgUiEventType.STEP_STARTED;
  stepName: string;
}

export interface StepFinishedEvent extends AgUiEventBase {
  type: typeof AgUiEventType.STEP_FINISHED;
  stepName: string;
}

/** 在 AG-UI 流中携带一条 A2UI v0.8 server→client 消息 */
export const A2UI_MESSAGE_CUSTOM_NAME = 'a2ui.message';

/** 流式推送整段 JSONL 协议的字节片段 */
export const A2UI_JSON_CHUNK_CUSTOM_NAME = 'a2ui.json.chunk';

export interface CustomEvent extends AgUiEventBase {
  type: typeof AgUiEventType.CUSTOM;
  name: string;
  value: unknown;
}

export type AgUiEvent =
  | RunStartedEvent
  | RunFinishedEvent
  | RunErrorEvent
  | StepStartedEvent
  | StepFinishedEvent
  | CustomEvent;

export interface AgUiMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system' | 'developer';
  content: string;
  /** 多模态用户输入：base64 data URL 或 HTTP(S) 图片 */
  images?: string[];
}

/** AG-UI POST /agent/run 请求体（playground mock agent 使用的子集） */
export interface RunAgentInput {
  threadId: string;
  runId: string;
  parentRunId?: string;
  messages: AgUiMessage[];
  forwardedProps?: RunAgentForwardedProps;
}

export interface A2uiMessageCustomValue {
  index: number;
  message: A2UIMessage;
}

export interface A2uiJsonChunkCustomValue {
  index: number;
  chunk: string;
}

/** agent/run 流式载荷：逐条 a2ui.message 或 JSONL 分片 */
export type AgentStreamMode = 'message' | 'jsonl-chunk';

export interface RunAgentForwardedProps {
  mockId?: string;
  sessionId?: string;
  /** 未指定 mockId 时从复合场景中随机选择 */
  randomComposite?: boolean;
  /** 多轮微调：客户端当前已渲染的 A2UI 完整文档 */
  currentA2uiDocument?: A2UIMessage;
}
