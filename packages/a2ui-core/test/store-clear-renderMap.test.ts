import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, type A2UIMessage } from '../src';
import type { RenderMap } from '../src/store';
import localUpdateButtonDocument from '../mock/local-update-button.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderMap[string],
  Column: ((props) => ({ type: 'Column', props })) as RenderMap[string],
  Button: ((props) => ({ type: 'Button', props })) as RenderMap[string],
};

describe('store.clear preserves renderMap', () => {
  it('keeps renderMap so vnodes remain valid React elements after resetForNewDocument', () => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);

    for (const message of documentToMessages(localUpdateButtonDocument as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    a2uiParser.resetForNewDocument();
    expect(store.getState().renderMap).to.equal(mockRenderMap);

    for (const message of documentToMessages(localUpdateButtonDocument as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    const titleNode = store.getState().getHydrateNode('status-text');
    const vnode = titleNode?._vnode as { type?: unknown };
    expect(vnode?.type).to.exist;
    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-column');
  });
});
