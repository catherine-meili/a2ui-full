import { ATOMIC_COMPONENT_MOCKS, CATALOG_DOCUMENT_MOCKS, type MockOption } from 'a2ui-core';
import type { A2UIMessage, ComponentTree } from 'a2ui-core';
import { isAgentBoilerplateMessage } from '../agentChatMode';
import type { StreamSourceMode } from '../agentChatConstants';
import type { ProtocolSnapshot } from '../protocolSnapshot';
import type { ChatMessage } from './types';

/** 下拉可选的全部 Mock（复合场景 + 原子组件） */
export const MOCK_OPTIONS: MockOption[] = [...CATALOG_DOCUMENT_MOCKS, ...ATOMIC_COMPONENT_MOCKS];

/** 纯 LLM 对话历史：过滤空内容，供 consumeLlmChatSse 使用 */
export function buildLlmHistory(messages: ChatMessage[]): {
  role: 'user' | 'assistant';
  content: string;
}[] {
  return messages
    .filter((m) => m.content.trim())
    .map((m) => ({ role: m.role, content: m.content }));
}

/**
 * 组装 POST /api/agent 的 messages 数组。
 * 会过滤 Agent 内部状态文案，并保留多模态图片字段。
 */
export function buildA2uiAgentMessages(
  priorMessages: ChatMessage[],
  current: { content: string; images?: string[] },
): Array<{ role: 'user' | 'assistant'; content: string; images?: string[] }> {
  const history = priorMessages
    .filter(
      (m) =>
        !isAgentBoilerplateMessage(m.content) && (m.content.trim() || (m.images?.length ?? 0) > 0),
    )
    .map((m) => ({
      role: m.role,
      content: m.content.trim() || '（参考图片）',
      ...(m.images?.length ? { images: m.images } : {}),
    }));

  return [
    ...history,
    {
      role: 'user' as const,
      content: current.content,
      ...(current.images?.length ? { images: current.images } : {}),
    },
  ];
}

export function findCompositeMock(mockId: string) {
  return CATALOG_DOCUMENT_MOCKS.find((mock) => mock.id === mockId);
}

/** 当前协议快照是否来自 Agent SSE（用于 refine 判定） */
export function isAgentProtocolSnapshot(snapshot: ProtocolSnapshot | null): boolean {
  if (!snapshot) return false;
  return snapshot.source.includes('/api/agent');
}

/** refine 模式下传给 Agent 的 currentA2uiDocument（仅 LLM + 已有 Agent UI） */
export function resolveAgentRefineDocument(
  streamSource: StreamSourceMode,
  protocolSnapshot: ProtocolSnapshot | null,
  componentTree: ComponentTree | null,
): A2UIMessage | undefined {
  if (streamSource !== 'llm' || !componentTree || !isAgentProtocolSnapshot(protocolSnapshot)) {
    return undefined;
  }
  return JSON.parse(protocolSnapshot!.documentJson) as A2UIMessage;
}
