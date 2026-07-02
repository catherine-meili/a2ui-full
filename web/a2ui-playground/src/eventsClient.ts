import type { UserActionPayload } from 'a2ui-react';
import {
  consumeAgUiSseResponse,
  type AgentSseStreamCallbacks,
} from './aguiClient';

export interface PostClientUserActionOptions {
  userAction: UserActionPayload;
  sessionId: string;
  /** 为 true 时 POST /api/v1/events?stream=true 并以 SSE 接收 mock 后续 UI */
  stream?: boolean;
  mockId?: string;
  signal?: AbortSignal;
}

/**
 * 将 Playground 内 userAction 上报至 Server（可选 SSE 后续流）。
 */
export async function postClientUserAction(
  options: PostClientUserActionOptions,
  callbacks: AgentSseStreamCallbacks = {},
): Promise<void> {
  const params = new URLSearchParams();
  if (options.stream) {
    params.set('stream', 'true');
  }
  if (options.mockId) {
    params.set('mockId', options.mockId);
  }

  const query = params.toString();
  const response = await fetch(
    `/api/v1/events${query ? `?${query}` : ''}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: options.sessionId,
        userAction: options.userAction,
      }),
      signal: options.signal,
    },
  );

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `POST /api/v1/events 失败 (${response.status})${text ? `: ${text.slice(0, 200)}` : ''}`,
    );
  }

  if (options.stream) {
    await consumeAgUiSseResponse(response, callbacks);
    return;
  }

  await response.json();
}
