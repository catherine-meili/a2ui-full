import type { UserActionPayload } from '../types.js';

export interface SessionState {
  id: string;
  createdAt: number;
  lastInput?: string;
  lastUserAction?: UserActionPayload;
}

const sessions = new Map<string, SessionState>();

export function getOrCreateSession(sessionId?: string): SessionState {
  if (sessionId && sessions.has(sessionId)) {
    return sessions.get(sessionId)!;
  }

  const id = sessionId ?? crypto.randomUUID();
  const state: SessionState = { id, createdAt: Date.now() };
  sessions.set(id, state);
  return state;
}

export function updateSession(
  sessionId: string,
  patch: Partial<Pick<SessionState, 'lastInput' | 'lastUserAction'>>,
): SessionState {
  const state = getOrCreateSession(sessionId);
  Object.assign(state, patch);
  sessions.set(sessionId, state);
  return state;
}

export function getSession(sessionId: string): SessionState | undefined {
  return sessions.get(sessionId);
}
