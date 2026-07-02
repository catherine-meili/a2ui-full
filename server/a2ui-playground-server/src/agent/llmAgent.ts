import type { A2UIMessage } from 'a2ui-core';
import { generateA2uiMessages } from '../llm/openaiA2ui.js';
import type { A2uiAgent, AgentGenerateContext } from '../types.js';

/**
 * LLM A2UI Agent：根据自然语言 / 图片（多模态）生成符合 v0.8 协议的 UI JSON。
 */
export class LlmAgent implements A2uiAgent {
  async generate(context: AgentGenerateContext): Promise<A2UIMessage[]> {
    return generateA2uiMessages({
      input: context.input,
      images: context.images,
      messages: context.messages,
      currentA2uiDocument: context.currentA2uiDocument,
    });
  }
}
