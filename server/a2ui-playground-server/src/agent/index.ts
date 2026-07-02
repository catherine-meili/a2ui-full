import type { AgentKind, A2uiAgent } from '../types.js';
import { LlmAgent } from './llmAgent.js';
import { MockAgent } from './mockAgent.js';
import { TemplateAgent } from './templateAgent.js';

export { MockAgent } from './mockAgent.js';
export { TemplateAgent } from './templateAgent.js';
export { LlmAgent } from './llmAgent.js';
export { loadCatalog, loadMockDocument, pickMockIdFromInput } from './mockCatalog.js';
export { buildA2uiAgentSystemPrompt } from './prompts/a2uiAgentPrompt.js';

export function resolveAgentKind(): AgentKind {
  const raw = (process.env.A2UI_AGENT ?? 'mock').toLowerCase();
  if (raw === 'llm') return 'llm';
  if (raw === 'template') return 'template';
  return 'mock';
}

export function createAgent(kind: AgentKind = resolveAgentKind()): A2uiAgent {
  switch (kind) {
    case 'llm':
      return new LlmAgent();
    case 'template':
      return new TemplateAgent();
    case 'mock':
    default:
      return new MockAgent();
  }
}
