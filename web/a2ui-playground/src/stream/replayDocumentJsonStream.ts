import {
  a2uiParser,
  documentToMessages,
  init,
  JsonStreamBuffer,
  type A2UIMessage,
  type ComponentTree,
} from 'a2ui-core';
import { playgroundRenderMap } from '../a2ui/playgroundRenderMap';

/** 模拟不完整 JSON 字节流：每 chunk 字符数 */
export const JSON_STREAM_CHUNK_SIZE = 50;

/** chunk 间隔（ms）；0 表示尽快推送 */
export const JSON_STREAM_CHUNK_DELAY_MS = 0;

export type DocumentJsonStreamPhase = 'streaming-json' | 'replaying-messages';

export interface DocumentJsonStreamStep {
  componentTree: ComponentTree | null;
  done: boolean;
  phase: DocumentJsonStreamPhase;
}

/**
 * 两阶段 JSON document 流式模拟（工具栏「模拟流」）：
 * 1. 按 chunk 推送不完整 JSON，JsonStreamBuffer document 模式凑齐后得到 messages
 * 2. 逐条 parseMessage，触发组件树增量更新与 StreamFade
 *
 * @returns cancel — 调用后停止定时器与后续 parse
 */
export function replayDocumentJsonStream(
  document: A2UIMessage,
  onStep: (payload: DocumentJsonStreamStep) => void,
  chunkSize = JSON_STREAM_CHUNK_SIZE,
  chunkDelayMs = JSON_STREAM_CHUNK_DELAY_MS,
): () => void {
  const jsonSource = JSON.stringify(document);
  const byteBuffer = new JsonStreamBuffer({ mode: 'document' });

  let offset = 0;
  let cancelled = false;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let collectedMessages: A2UIMessage[] | null = null;
  let messageIndex = 0;
  let parserReady = false;

  const cancel = () => {
    cancelled = true;
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  };

  const ensureParser = () => {
    if (parserReady) return;
    init({ renderMap: playgroundRenderMap });
    a2uiParser.setRenderTree(null);
    a2uiParser.resetStreamBuffer();
    parserReady = true;
  };

  const replayNextMessage = () => {
    if (cancelled || !collectedMessages) return;

    if (messageIndex >= collectedMessages.length) {
      onStep({
        componentTree: a2uiParser.getComponentTree(),
        done: true,
        phase: 'replaying-messages',
      });
      return;
    }

    ensureParser();
    a2uiParser.parseMessage(collectedMessages[messageIndex]);
    messageIndex += 1;

    onStep({
      componentTree: a2uiParser.getComponentTree(),
      done: false,
      phase: 'replaying-messages',
    });

    timeoutId = setTimeout(replayNextMessage, chunkDelayMs);
  };

  const collectMessagesIfReady = (): boolean => {
    if (collectedMessages) return true;

    const flushed = byteBuffer.flush();
    if (flushed.length > 0) {
      collectedMessages = flushed;
      return true;
    }

    return false;
  };

  const runJsonChunk = () => {
    if (cancelled) return;

    if (collectedMessages) {
      replayNextMessage();
      return;
    }

    if (offset >= jsonSource.length) {
      if (!collectMessagesIfReady()) {
        collectedMessages = documentToMessages(document as A2UIMessage);
      }
      onStep({ componentTree: null, done: false, phase: 'streaming-json' });
      timeoutId = setTimeout(replayNextMessage, chunkDelayMs);
      return;
    }

    const chunk = jsonSource.slice(offset, offset + chunkSize);
    offset += chunkSize;

    const ready = byteBuffer.append(chunk);
    if (ready.length > 0) {
      collectedMessages = ready;
      onStep({ componentTree: null, done: false, phase: 'streaming-json' });
      timeoutId = setTimeout(replayNextMessage, chunkDelayMs);
      return;
    }

    onStep({ componentTree: null, done: false, phase: 'streaming-json' });
    timeoutId = setTimeout(runJsonChunk, chunkDelayMs);
  };

  timeoutId = setTimeout(runJsonChunk, 0);

  return cancel;
}
