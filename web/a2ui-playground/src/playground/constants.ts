import type React from 'react';

/** 右侧 Agent 对话面板固定宽度（px） */
export const CHAT_PANEL_WIDTH = 400;

/** 聊天消息列表最小高度，避免面板过矮时输入区被挤没 */
export const CHAT_MESSAGES_MIN_HEIGHT = 320;

/** 距底部小于该阈值时，新消息自动滚到底部 */
export const CHAT_SCROLL_STICK_THRESHOLD_PX = 48;

/** Agent SSE JSONL 分片默认间隔（ms），与「模拟流」观感接近 */
export const AGENT_STREAM_CHUNK_DELAY_MS = 24;

/** Agent SSE JSONL 分片大小（字符） */
export const AGENT_STREAM_CHUNK_SIZE = 48;

/** Playground 预览区主色（覆盖 beginRendering.styles.primaryColor 的展示用色） */
export const PLAYGROUND_DEFAULT_PRIMARY = '#1677ff';

/** 左上工具栏 Button / Select 统一高度 */
export const TOOLBAR_CONTROL_HEIGHT = 32;

export const toolbarControlStyle: React.CSSProperties = { height: TOOLBAR_CONTROL_HEIGHT };

/** 相对 Ant Design 默认左右 padding（约 15px）略收窄，总宽约少 5px */
export const toolbarButtonStyle: React.CSSProperties = {
  ...toolbarControlStyle,
  paddingInline: 12,
};

/** Store / JSON 调试弹窗内 pre 块样式 */
export const storePreStyle: React.CSSProperties = {
  margin: 0,
  padding: 12,
  background: '#fafafa',
  borderRadius: 4,
  fontSize: 12,
  lineHeight: 1.5,
  maxHeight: 360,
  overflow: 'auto',
};
