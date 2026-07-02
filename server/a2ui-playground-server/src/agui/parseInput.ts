import type { A2UIMessage } from 'a2ui-core';
import type { GenerateRequestBody } from '../types.js';
import type { AgUiMessage, RunAgentInput } from './types.js';

function isA2uiDocument(value: unknown): value is A2UIMessage {
  if (!value || typeof value !== 'object') return false;
  const doc = value as A2UIMessage;
  return Boolean(
    doc.beginRendering || doc.surfaceUpdate || doc.dataModelUpdate || doc.deleteSurface,
  );
}

export function extractPriorChatMessages(messages: AgUiMessage[]): AgUiMessage[] {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === 'user') {
      return messages.slice(0, i);
    }
  }
  return messages;
}
export function extractLastUserText(messages: AgUiMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role === 'user' && message.content.trim()) {
      return message.content.trim();
    }
  }
  return '';
}

export function extractLastUserImages(messages: AgUiMessage[]): string[] | undefined {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role !== 'user') continue;
    const images = message.images?.filter((url) => typeof url === 'string' && url.trim());
    if (images?.length) return images;
  }
  return undefined;
}

export function runAgentInputToGenerateContext(
  input: RunAgentInput,
): {
  threadId: string;
  runId: string;
  input: string;
  images?: string[];
  mockId?: string;
  sessionId?: string;
  messages: AgUiMessage[];
  currentA2uiDocument?: A2UIMessage;
} {
  const forwarded = input.forwardedProps ?? {};
  const currentA2uiDocument = isA2uiDocument(forwarded.currentA2uiDocument)
    ? forwarded.currentA2uiDocument
    : undefined;

  return {
    threadId: input.threadId,
    runId: input.runId,
    input: extractLastUserText(input.messages),
    images: extractLastUserImages(input.messages),
    mockId: typeof forwarded.mockId === 'string' ? forwarded.mockId : undefined,
    sessionId:
      typeof forwarded.sessionId === 'string' ? forwarded.sessionId : input.threadId,
    messages: input.messages,
    currentA2uiDocument,
  };
}

export function isRunAgentInput(body: unknown): body is RunAgentInput {
  if (!body || typeof body !== 'object') return false;
  const candidate = body as RunAgentInput;
  return (
    typeof candidate.threadId === 'string' &&
    typeof candidate.runId === 'string' &&
    Array.isArray(candidate.messages)
  );
}

export function simpleBodyToRunAgentInput(body: GenerateRequestBody): RunAgentInput {
  const threadId = body.sessionId ?? crypto.randomUUID();
  return {
    threadId,
    runId: crypto.randomUUID(),
    messages: [
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: body.input ?? '',
      },
    ],
    forwardedProps: {
      mockId: body.mockId,
      sessionId: threadId,
    },
  };
}
