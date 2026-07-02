import {
  JsonStreamBuffer,
  a2uiParser,
  documentToMessages,
  type A2UIMessage,
  type ComponentTree,
  type DataModel,
} from 'a2ui-core';

export function messagesToJsonl(messages: A2UIMessage[]): string {
  if (messages.length === 0) return '';
  return `${messages.map((message) => JSON.stringify(message)).join('\n')}\n`;
}

export function chunkText(text: string, chunkSize: number): string[] {
  if (!text) return [];
  const size = Math.max(1, chunkSize);
  const chunks: string[] = [];
  for (let offset = 0; offset < text.length; offset += size) {
    chunks.push(text.slice(offset, offset + size));
  }
  return chunks;
}

export function markAllHydrateNodesMounted(): void {
  const store = a2uiParser.getStore();
  if (!store) return;
  for (const componentId of Object.keys(store.getState().hydrateNodeMap)) {
    a2uiParser.markHydrateNodeMounted(componentId);
  }
}

export interface JsonlChunkPlaybackCallbacks {
  onMessagesParsed?: (count: number) => void;
  onTreeUpdate?: (tree: ComponentTree | null, dataModel: DataModel) => void;
  onDone?: () => void;
}

/** 将 JSONL 文本按固定大小分片，模拟网络流式到达 */
export function replayJsonlChunkStream(
  jsonl: string,
  callbacks: JsonlChunkPlaybackCallbacks,
  options?: { chunkSize?: number; chunkDelayMs?: number },
): () => void {
  const chunks = chunkText(jsonl, options?.chunkSize ?? 48);
  const buffer = new JsonStreamBuffer({ mode: 'jsonl' });
  let cancelled = false;
  let index = 0;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let parsedTotal = 0;

  const pump = () => {
    if (cancelled || index >= chunks.length) {
      const tail = buffer.flush();
      for (const message of tail) {
        a2uiParser.parseMessage(message);
        parsedTotal += 1;
      }
      markAllHydrateNodesMounted();
      callbacks.onMessagesParsed?.(parsedTotal);
      callbacks.onTreeUpdate?.(
        a2uiParser.getComponentTree(),
        a2uiParser.getDataModel(),
      );
      callbacks.onDone?.();
      return;
    }

    const ready = buffer.append(chunks[index]!);
    index += 1;
    for (const message of ready) {
      a2uiParser.parseMessage(message);
      parsedTotal += 1;
    }
    callbacks.onMessagesParsed?.(parsedTotal);
    callbacks.onTreeUpdate?.(
      a2uiParser.getComponentTree(),
      a2uiParser.getDataModel(),
    );

    timeoutId = setTimeout(pump, options?.chunkDelayMs ?? 40);
  };

  pump();

  return () => {
    cancelled = true;
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  };
}

export function resetParserForNewRun(): void {
  a2uiParser.resetForNewDocument();
  a2uiParser.setRenderTree(null);
}

/** 用 canonical 文档重放 store（微调结束后与 merge 结果对齐，避免孤儿节点未挂树） */
export function reparseDocumentFromMessages(messages: A2UIMessage[]): void {
  a2uiParser.resetForNewDocument();
  for (const message of messages) {
    a2uiParser.parseMessage(message);
  }
}

export function documentToJsonl(document: A2UIMessage): string {
  return messagesToJsonl(documentToMessages(document));
}
