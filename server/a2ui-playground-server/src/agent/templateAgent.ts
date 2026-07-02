import { documentToMessages, type A2UIMessage } from 'a2ui-core';
import type { A2uiAgent, AgentGenerateContext } from '../types.js';

const SURFACE_ID = 'surface-agent-generated';

/**
 * 兜底 agent：根据用户文本构建最小 A2UI 文档（无 LLM）。
 * 在 mock 路由未命中且未配置 OPENAI 时有用。
 */
export class TemplateAgent implements A2uiAgent {
  async generate(context: AgentGenerateContext): Promise<A2UIMessage[]> {
    const displayText =
      context.input.trim() || '（空提示 — 请描述你想要的 UI）';

    const document: A2UIMessage = {
      beginRendering: {
        surfaceId: SURFACE_ID,
        root: 'root-column',
      },
      surfaceUpdate: {
        surfaceId: SURFACE_ID,
        components: [
          {
            id: 'root-column',
            component: {
              Column: {
                children: { explicitList: ['title-text', 'body-text', 'hint-text'] },
                distribution: 'start',
                alignment: 'stretch',
              },
            },
          },
          {
            id: 'title-text',
            component: {
              Text: {
                text: { literalString: 'Agent 响应（模板）' },
                usageHint: 'h2',
              },
            },
          },
          {
            id: 'body-text',
            component: {
              Text: {
                text: { literalString: displayText },
                usageHint: 'body',
              },
            },
          },
          {
            id: 'hint-text',
            component: {
              Text: {
                text: {
                  literalString:
                    '提示：可尝试关键词 购物车 / profile / local update，或在请求体中设置 mockId。',
                },
                usageHint: 'caption',
              },
            },
          },
        ],
      },
    };

    return documentToMessages(document);
  }
}
