import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, type RenderMap } from '../src';
import type { RenderFunction } from '../src/store';
import statusBadgeDemo from '../mock/status-badge-demo.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  StatusBadge: ((props) => ({ type: 'StatusBadge', props })) as RenderFunction,
};

describe('StatusBadge custom component', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetForNewDocument();
  });

  it('parses status-badge-demo mock and builds component tree', () => {
    for (const message of documentToMessages(statusBadgeDemo)) {
      a2uiParser.parseMessage(message);
    }

    const tree = a2uiParser.getComponentTree();
    expect(tree).to.not.equal(null);

    const badgeNode = a2uiParser
      .getStore()!
      .getState()
      .getHydrateNode('badge-success');
    expect(badgeNode).to.exist;

    const vnode = badgeNode?._vnode as {
      type?: string;
      props?: { variant?: string; label?: { literalString?: string } };
    };
    expect(vnode?.type).to.equal('StatusBadge');
    expect(vnode?.props?.variant).to.equal('success');
    expect(vnode?.props?.label?.literalString).to.equal('已完成');
  });

  it('beginRendering includes playground extended catalogId', () => {
    expect(statusBadgeDemo.beginRendering?.catalogId).to.equal(
      'https://a2ui.org/playground/catalog/v0_8/extended.json',
    );
  });
});
