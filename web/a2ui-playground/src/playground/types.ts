/** 右侧聊天面板单条消息（用户 / Agent 助手） */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
}
