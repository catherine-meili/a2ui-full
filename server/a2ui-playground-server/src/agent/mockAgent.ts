import { documentToMessages, type A2UIMessage } from 'a2ui-core';
import type { A2uiAgent, AgentGenerateContext } from '../types.js';
import { loadMockDocument, pickMockIdFromInput } from './mockCatalog.js';
import { TemplateAgent } from './templateAgent.js';

/**
 * 根据用户输入路由到 catalog JSON mock，再通过 a2ui-core 拆成 JSONL 消息。
 * 就绪后可替换或与 LLM agent 组合。
 */
export class MockAgent implements A2uiAgent {
  private readonly template = new TemplateAgent();

  async generate(context: AgentGenerateContext): Promise<A2UIMessage[]> {
    const mockId = context.mockId ?? pickMockIdFromInput(context.input);

    if (!mockId) {
      return this.template.generate(context);
    }

    try {
      const document = loadMockDocument(mockId);
      return documentToMessages(document);
    } catch (error) {
      console.warn('[MockAgent] failed to load mock', mockId, error);
      return this.template.generate(context);
    }
  }
}
