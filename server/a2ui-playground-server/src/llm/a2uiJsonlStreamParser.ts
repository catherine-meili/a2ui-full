import { normalizeToMessages, type A2UIMessage } from 'a2ui-core';

function tryParseObject(text: string): A2UIMessage | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as A2UIMessage;
    }
  } catch {
    // 不完整或非 JSON
  }
  return null;
}

/**
 * 增量 JSONL 解析器：接收 LLM token delta，逐行凑齐完整 JSON 对象后
 * 通过 normalizeToMessages 拆成可独立渲染的 A2UI 协议消息。
 *
 * 兼容 LLM 偶发输出：markdown 代码块围栏、整包（多行）单个 JSON 文档。
 */
export class A2uiJsonlStreamParser {
  private buffer = '';

  /** 追加一段 LLM 文本 delta，返回本次新凑齐的（已拆分）协议消息 */
  push(delta: string): A2UIMessage[] {
    this.buffer += stripFenceMarkers(delta);
    return this.drainLines();
  }

  /** 流结束时调用：先排空整行，再把剩余缓冲当作单个 JSON 文档兜底解析 */
  flush(): A2UIMessage[] {
    const messages = this.drainLines();
    const rest = this.buffer.trim();
    this.buffer = '';
    if (rest) {
      const parsed = tryParseObject(rest);
      if (parsed) {
        messages.push(...normalizeToMessages(parsed));
      }
    }
    return messages;
  }

  private drainLines(): A2UIMessage[] {
    const out: A2UIMessage[] = [];

    let newlineIndex = this.buffer.indexOf('\n');
    while (newlineIndex >= 0) {
      const line = this.buffer.slice(0, newlineIndex).trim();
      const remainder = this.buffer.slice(newlineIndex + 1);

      if (!line) {
        this.buffer = remainder;
        newlineIndex = this.buffer.indexOf('\n');
        continue;
      }

      const parsed = tryParseObject(line);
      if (parsed) {
        out.push(...normalizeToMessages(parsed));
        this.buffer = remainder;
        newlineIndex = this.buffer.indexOf('\n');
      } else {
        // 该行还不是一个完整 JSON 对象（可能是多行 pretty-print），等待更多 token
        break;
      }
    }

    return out;
  }
}

/** 去除 markdown 代码块围栏标记（```json / ```），保留 JSON 内容 */
function stripFenceMarkers(text: string): string {
  return text.replace(/```(?:json)?/gi, '');
}
