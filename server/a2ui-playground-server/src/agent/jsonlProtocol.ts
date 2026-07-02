import type { A2UIMessage } from 'a2ui-core';

/** 将 A2UI 消息列表编码为 JSONL 文本（一行一条协议消息） */
export function messagesToJsonl(messages: A2UIMessage[]): string {
  if (messages.length === 0) return '';
  return `${messages.map((message) => JSON.stringify(message)).join('\n')}\n`;
}

/** 将 JSONL 文本切成固定长度片段，用于 CUSTOM a2ui.json.chunk */
export function chunkText(text: string, chunkSize: number): string[] {
  if (!text) return [];
  const size = Math.max(1, chunkSize);
  const chunks: string[] = [];
  for (let offset = 0; offset < text.length; offset += size) {
    chunks.push(text.slice(offset, offset + size));
  }
  return chunks;
}
