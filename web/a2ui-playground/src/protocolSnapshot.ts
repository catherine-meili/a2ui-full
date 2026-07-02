import {
  documentToMessages,
  mergeMessagesToDocument,
  type A2UIMessage,
} from 'a2ui-core';
import { messagesToJsonl } from './stream/jsonlChunkPlayer';

export type { A2UIMessage };
export { mergeMessagesToDocument };

export interface ProtocolSnapshot {
  source: string;
  messageCount: number;
  jsonl: string;
  documentJson: string;
}

export function buildProtocolSnapshot(
  messages: A2UIMessage[],
  source: string,
): ProtocolSnapshot {
  const doc = mergeMessagesToDocument(messages);
  return {
    source,
    messageCount: messages.length,
    jsonl: messagesToJsonl(messages),
    documentJson: JSON.stringify(doc, null, 2),
  };
}

export function buildProtocolSnapshotFromDocument(
  document: A2UIMessage,
  source: string,
): ProtocolSnapshot {
  return buildProtocolSnapshot(documentToMessages(document), source);
}
