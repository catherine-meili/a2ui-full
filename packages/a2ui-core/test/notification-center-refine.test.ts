import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, mergeA2uiDocuments, mergeMessagesToDocument, type A2UIMessage } from '../src';
import agentCallback from '../mock/agent-callback.json';
import notificationCenter from './fixtures/notification-center.json';

const mockRenderMap = {
  Text: (p: Record<string, unknown>) => ({ type: 'Text', props: p }),
  Column: (p: Record<string, unknown>) => ({ type: 'Column', props: p, children: [] }),
  Row: (p: Record<string, unknown>) => ({ type: 'Row', props: p, children: [] }),
  List: (p: Record<string, unknown>) => ({ type: 'List', props: p, children: [] }),
  Icon: (p: Record<string, unknown>) => ({ type: 'Icon', props: p }),
  Divider: (p: Record<string, unknown>) => ({ type: 'Divider', props: p }),
  Card: (p: Record<string, unknown>) => ({ type: 'Card', props: p, children: [] }),
  Button: (p: Record<string, unknown>) => ({ type: 'Button', props: p }),
  Image: (p: Record<string, unknown>) => ({ type: 'Image', props: p }),
};

describe('refine mode mis-fire: mock loaded then full LLM document', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('simulates playground: mock on mount then agent returns notification-center', () => {
    for (const message of documentToMessages(agentCallback as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }
    expect(a2uiParser.getComponentTree()).to.not.equal(null);

    // refine path: only resetStreamBuffer, no clear / resetContext
    a2uiParser.resetStreamBuffer();

    const collected: A2UIMessage[] = [];
    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      collected.push(message);
      a2uiParser.parseMessage(message);
    }

    const tree = a2uiParser.getComponentTree();
    expect(tree?.root.componentId).to.equal('root-col');

    const merged = mergeA2uiDocuments(
      agentCallback as A2UIMessage,
      mergeMessagesToDocument(collected),
    );
    expect(merged.surfaceUpdate?.components.length).to.be.at.least(20);
  });
});
