import type { A2UIMessage } from 'a2ui-core';
import type { AgUiMessage } from './agui/types.js';

export interface GenerateRequestBody {
  /** 用户提示词 / 发给 agent 的指令 */
  input: string;
  sessionId?: string;
  /** 开发用：强制指定 catalog mock id（见 packages/a2ui-core/mock/catalog.json） */
  mockId?: string;
}

export interface UserActionPayload {
  name: string;
  surfaceId: string;
  sourceComponentId: string;
  timestamp: string;
  context: Record<string, unknown>;
}

export interface ClientEventBody {
  userAction?: UserActionPayload;
  error?: Record<string, unknown>;
  sessionId?: string;
}

export interface AgentGenerateContext {
  sessionId: string;
  input: string;
  /** 多模态：data URL 或 HTTP(S) 图片地址 */
  images?: string[];
  mockId?: string;
  lastUserAction?: UserActionPayload;
  /** 完整对话历史（含本轮 user） */
  messages?: AgUiMessage[];
  /** 多轮微调：上一轮已渲染的 A2UI 文档 */
  currentA2uiDocument?: A2UIMessage;
}

export interface A2uiAgent {
  /** 生成本轮 server→client 的 A2UI 消息 */
  generate(context: AgentGenerateContext): Promise<A2UIMessage[]>;
}

export type AgentKind = 'mock' | 'template' | 'llm';
