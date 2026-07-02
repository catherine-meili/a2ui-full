import { expect } from 'chai';
import {
  init,
  a2uiParser,
  documentToMessages,
  getValueAtPath,
  type A2UIMessage,
  type RenderMap,
} from '../src';
import type { RenderFunction } from '../src/store';
import sectionPanelDemo from '../mock/section-panel-nested-demo.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  Icon: ((props) => ({ type: 'Icon', props })) as RenderFunction,
  StatusBadge: ((props) => ({ type: 'StatusBadge', props })) as RenderFunction,
  SectionPanel: ((props) => ({ type: 'SectionPanel', props, children: [] })) as RenderFunction,
};

function isReachable(
  tree: NonNullable<ReturnType<typeof a2uiParser.getComponentTree>>,
  componentId: string,
): boolean {
  const walk = (node: typeof tree.root): boolean => {
    if (node.componentId === componentId) return true;
    return node.children.some(walk);
  };
  return walk(tree.root);
}

describe('SectionPanel nested custom component', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetForNewDocument();
  });

  it('parses 3-level SectionPanel nesting and binds data', () => {
    for (const message of documentToMessages(sectionPanelDemo as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    const model = a2uiParser.getDataModel('surface-section-panel') ?? {};
    expect(getValueAtPath(model, '/alert/level3Title')).to.equal('三级 · 节点详情');
    expect(getValueAtPath(model, '/alert/nodeStatus')).to.equal('健康');

    const tree = a2uiParser.getComponentTree();
    expect(tree).to.not.equal(null);
    expect(isReachable(tree!, 'section-l1')).to.equal(true);
    expect(isReachable(tree!, 'section-l2')).to.equal(true);
    expect(isReachable(tree!, 'section-l3')).to.equal(true);
    expect(isReachable(tree!, 'node-badge')).to.equal(true);

    const l1 = a2uiParser.getStore()!.getState().getHydrateNode('section-l1');
    const vnode = l1?._vnode as {
      type?: string;
      props?: { child?: string; accent?: string };
    };
    expect(vnode?.type).to.equal('SectionPanel');
    expect(vnode?.props?.child).to.equal('col-l1');
    expect(vnode?.props?.accent).to.equal('primary');
  });
});
