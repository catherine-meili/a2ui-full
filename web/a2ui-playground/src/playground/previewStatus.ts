import type { ComponentTree } from 'a2ui-core';
import type { MockOption } from 'a2ui-core';
import type { UserActionPayload } from 'a2ui-react';

/** 左侧预览区占位文案（随加载 / 模式变化） */
export function getPreviewPlaceholder(params: {
  llmOnlyMode: boolean;
  serverJsonLoading: boolean;
  chatLoading: boolean;
  feedRunning: boolean;
  streamPhase: 'streaming-json' | 'replaying-messages' | null;
  selectedMock: MockOption | undefined;
}): string {
  const { llmOnlyMode, serverJsonLoading, chatLoading, feedRunning, streamPhase, selectedMock } =
    params;

  if (llmOnlyMode) return 'LLM 对话测试模式 — A2UI 预览已禁用';
  if (serverJsonLoading) return '正在请求 Server JSON (sse=false)...';
  if (chatLoading) return 'Agent 流式加载预览中…';
  if (feedRunning) {
    return streamPhase === 'streaming-json'
      ? '等待 JSON 文档字节流凑齐...'
      : '等待协议消息逐条解析...';
  }
  if (selectedMock) {
    return `已选模拟场景「${selectedMock.label}」，点击「模拟流」回放协议`;
  }
  return '在右侧描述 UI，由 Agent 通过 SSE 流式渲染；调试可选模拟场景';
}

/** 工具栏下方一行状态摘要（有内容时优先于默认场景说明） */
export function buildToolbarStatusParts(params: {
  serverJsonStatus: string | null;
  serverJsonError: string | null;
  chatStatusLine: string | null;
  streamStatusText: string;
  lastUserAction: UserActionPayload | null;
}): string[] {
  return [
    params.serverJsonStatus,
    params.serverJsonError ? `错误：${params.serverJsonError}` : null,
    params.chatStatusLine,
    params.streamStatusText || null,
    params.lastUserAction ? `userAction：${params.lastUserAction.name}` : null,
  ].filter(Boolean) as string[];
}

/** 模拟流进行中的括号后缀 */
export function getStreamStatusText(
  feedRunning: boolean,
  streamPhase: 'streaming-json' | 'replaying-messages' | null,
): string {
  if (!feedRunning) return '';
  return streamPhase === 'streaming-json'
    ? '（JSON 字节流推送中…）'
    : '（协议消息逐条解析中…）';
}

/** 无 toolbarStatusParts 时的默认场景说明 */
export function getDefaultToolbarHint(params: {
  componentTree: ComponentTree | null;
  selectedMock: MockOption | undefined;
  streamStatusText: string;
}): string {
  const { componentTree, selectedMock, streamStatusText } = params;
  if (componentTree) {
    return selectedMock
      ? `模拟场景：${selectedMock.label}${streamStatusText}`
      : 'Agent 生成的 UI';
  }
  return selectedMock
    ? `模拟场景：${selectedMock.label}（未回放）`
    : '等待 Agent 生成或模拟流回放';
}
