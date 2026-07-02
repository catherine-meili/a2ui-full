import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, getValueAtPath, type A2UIMessage } from '../src';
import notificationCenter from './fixtures/notification-center.json';

const mockRenderMap = {
  Text: (p: Record<string, unknown>) => ({ type: 'Text', props: p }),
  Column: (p: Record<string, unknown>) => ({ type: 'Column', props: p, children: [] }),
  Row: (p: Record<string, unknown>) => ({ type: 'Row', props: p, children: [] }),
  List: (p: Record<string, unknown>) => ({ type: 'List', props: p, children: [] }),
  Icon: (p: Record<string, unknown>) => ({ type: 'Icon', props: p }),
  Divider: (p: Record<string, unknown>) => ({ type: 'Divider', props: p }),
};

describe('notification-center document', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('builds component tree on fresh parse', () => {
    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    const tree = a2uiParser.getComponentTree();
    expect(tree?.root.componentId).to.equal('root-col');
    expect(Object.keys(a2uiParser.getStore()!.getState().hydrateNodeMap)).to.have.lengthOf(20);
  });

  it('builds tree after store.clear() when context was reset (playground create flow)', () => {
    a2uiParser.getStore()!.getState().clear();
    a2uiParser.resetContext();

    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-col');
  });

  it('fails tree when store.clear() without resetContext (stale root bug)', () => {
    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }
    expect(a2uiParser.getComponentTree()).to.not.equal(null);

    a2uiParser.getStore()!.getState().clear();
    // simulate old bug: clear without resetContext, then parse new doc

    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    // resolveRootComponentId fallback should still find root-col
    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-col');
  });

  it('documents path binding mismatch for keys with slash', () => {
    for (const message of documentToMessages(notificationCenter as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    const model = a2uiParser.getDataModel('notification-center');
    const notif = getValueAtPath(model, '/notif') as Record<string, unknown>;
    expect(getValueAtPath(model, '/notif/1/time')).to.equal(undefined);
    expect(notif['1/time']).to.equal('10:30');
  });
});
