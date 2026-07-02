import { documentToMessages } from '../buffer';
import type { A2UIMessage } from '../parser';

/** Entry in mock/catalog.json — metadata only; UI payload lives in a separate .json file */
export interface MockCatalogEntry {
  id: string;
  label: string;
  description: string;
  /** Filename under mock/, e.g. local-update-button.json */
  document: string;
}

export interface MockOption {
  id: string;
  label: string;
  description: string;
  document: A2UIMessage;
}

/** Treat loaded JSON as an A2UI document (beginRendering + surfaceUpdate [+ dataModelUpdate]) */
export function asA2UIDocument(json: unknown): A2UIMessage {
  return json as A2UIMessage;
}

export function createMockOption(
  entry: MockCatalogEntry,
  documentJson: unknown,
): MockOption {
  return {
    id: entry.id,
    label: entry.label,
    description: entry.description,
    document: asA2UIDocument(documentJson),
  };
}

/** Same as agent stream prep: document JSON → JSONL message list */
export function messagesFromDocument(document: A2UIMessage): A2UIMessage[] {
  return documentToMessages(document);
}
