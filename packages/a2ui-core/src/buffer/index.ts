import type {
  A2UIMessage,
  BeginRendering,
  DataModelUpdate,
  DeleteSurface,
  SurfaceUpdate,
} from "../parser";

export type JsonStreamBufferMode = "jsonl" | "document";

/**
 * Emit dataModelUpdate before surfaceUpdate splits so stream replay resolves
 * path bindings as each component arrives (agent may still send data last).
 */
function appendDocumentMessages(doc: A2UIMessage, messages: A2UIMessage[]): void {
  if (doc.beginRendering) {
    messages.push({ beginRendering: doc.beginRendering });
  }

  if (doc.dataModelUpdate) {
    messages.push({ dataModelUpdate: doc.dataModelUpdate });
  }

  if (doc.surfaceUpdate) {
    messages.push(...splitSurfaceUpdate(doc.surfaceUpdate));
  }

  if (doc.deleteSurface) {
    messages.push({ deleteSurface: doc.deleteSurface });
  }
}

/** 将单条 A2UI 消息规范化为可独立解析的 JSONL 消息列表（surfaceUpdate 按 component 拆分） */
export function normalizeToMessages(message: A2UIMessage): A2UIMessage[] {
  const messages: A2UIMessage[] = [];
  appendDocumentMessages(message, messages);
  return messages;
}

/** 将完整 JSON 文档（如 mock/*.json）拆成逐条可解析的 A2UI JSONL 消息 */
export function documentToMessages(doc: A2UIMessage): A2UIMessage[] {
  const messages: A2UIMessage[] = [];
  appendDocumentMessages(doc, messages);
  return messages;
}

/** JSON.parse 完整 JSON 字符串，再转为 JSONL 消息列表 */
export function parseJsonDocumentToMessages(json: string): A2UIMessage[] {
  const trimmed = json.trim();
  if (!trimmed) return [];

  const parsed = JSON.parse(trimmed) as A2UIMessage;
  if (!isA2UIPayload(parsed)) return [];
  return documentToMessages(parsed);
}

function splitSurfaceUpdate(surfaceUpdate: SurfaceUpdate): A2UIMessage[] {
  const { surfaceId, components } = surfaceUpdate;

  return components.map((component) => ({
    surfaceUpdate: {
      surfaceId,
      components: [component],
    },
  }));
}

function isA2UIPayload(value: A2UIMessage): boolean {
  return !!(
    value.beginRendering ||
    value.surfaceUpdate ||
    value.dataModelUpdate ||
    value.deleteSurface
  );
}

function tryParseCompleteDocument(buffer: string): A2UIMessage[] {
  try {
    return parseJsonDocumentToMessages(buffer);
  } catch {
    return [];
  }
}

export interface JsonStreamBufferOptions {
  /** jsonl：按行增量解析（agent 流式）；document：整包 JSON 凑齐后转换 */
  mode?: JsonStreamBufferMode;
}

/**
 * 流式 JSON / JSONL 缓冲区。
 * append 返回当前已凑齐、可解析的消息列表（无需等整包收完，jsonl 模式下逐行 emit）。
 */
export class JsonStreamBuffer {
  private jsonBuffer = "";
  private documentConverted = false;
  private readonly mode: JsonStreamBufferMode;

  constructor(options: JsonStreamBufferOptions = {}) {
    this.mode = options.mode ?? "jsonl";
  }

  append(chunk: string): A2UIMessage[] {
    if (this.mode === "document" && this.documentConverted) return [];

    this.jsonBuffer += chunk;
    return this.drainReadyMessages();
  }

  flush(): A2UIMessage[] {
    if (this.mode === "document") {
      if (this.documentConverted) return [];
      const messages = tryParseCompleteDocument(this.jsonBuffer);
      if (messages.length > 0) {
        this.jsonBuffer = "";
        this.documentConverted = true;
        return messages;
      }

      const trimmed = this.jsonBuffer.trim();
      this.jsonBuffer = "";
      if (!trimmed) return [];

      try {
        return normalizeToMessages(JSON.parse(trimmed) as A2UIMessage);
      } catch {
        return [];
      }
    }

    const messages = this.drainJsonlLines();
    const trimmed = this.jsonBuffer.trim();
    if (trimmed) {
      try {
        messages.push(
          ...normalizeToMessages(JSON.parse(trimmed) as A2UIMessage),
        );
        this.jsonBuffer = "";
      } catch {
        // 仍不完整
      }
    }
    return messages;
  }

  getPending(): string {
    return this.jsonBuffer;
  }

  reset(): void {
    this.jsonBuffer = "";
    this.documentConverted = false;
  }

  private drainReadyMessages(): A2UIMessage[] {
    if (this.mode === "document") {
      const messages = tryParseCompleteDocument(this.jsonBuffer);
      if (messages.length === 0) return [];

      this.jsonBuffer = "";
      this.documentConverted = true;
      return messages;
    }

    return this.drainJsonlLines();
  }

  private drainJsonlLines(): A2UIMessage[] {
    const messages: A2UIMessage[] = [];

    while (this.jsonBuffer.includes("\n")) {
      const newlineIndex = this.jsonBuffer.indexOf("\n");
      const line = this.jsonBuffer.slice(0, newlineIndex).trim();
      this.jsonBuffer = this.jsonBuffer.slice(newlineIndex + 1);

      if (!line) continue;

      try {
        const parsed = JSON.parse(line) as A2UIMessage;
        messages.push(...normalizeToMessages(parsed));
      } catch {
        this.jsonBuffer = `${line}\n${this.jsonBuffer}`;
        break;
      }
    }

    return messages;
  }
}

/** @deprecated 使用 JsonStreamBuffer */
export const JsonlStreamBuffer = JsonStreamBuffer;

export type {
  A2UIMessage,
  BeginRendering,
  SurfaceUpdate,
  DataModelUpdate,
  DeleteSurface,
};
