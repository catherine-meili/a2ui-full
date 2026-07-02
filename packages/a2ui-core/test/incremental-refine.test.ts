import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, type A2UIMessage, type RenderMap } from '../src';
import type { RenderFunction } from '../src/store';
import localUpdateButtonDocument from '../mock/local-update-button.json';

const document = localUpdateButtonDocument as A2UIMessage;
const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
};

describe('incremental surfaceUpdate refine', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('updates one component in place without clearing the tree', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }
    a2uiParser.markHydrateNodeMounted('update-btn-label');

    const beforeTree = a2uiParser.getComponentTree();
    expect(beforeTree).to.not.equal(null);

    a2uiParser.parseMessage({
      surfaceUpdate: {
        surfaceId: 'surface-local-update',
        components: [
          {
            id: 'update-btn-label',
            component: {
              Text: {
                text: { literalString: '立即购买' },
                usageHint: 'body',
              },
            },
          },
        ],
      },
    });

    const afterTree = a2uiParser.getComponentTree();
    expect(afterTree).to.not.equal(null);
    expect(Object.keys(a2uiParser.getStore()!.getState().hydrateNodeMap)).to.have.lengthOf(4);

    const labelNode = a2uiParser
      .getStore()!
      .getState()
      .getHydrateNode('update-btn-label');
    expect(labelNode?.hasMounted).to.equal(true);

    const vnode = labelNode?._vnode as { props?: { text?: { literalString?: string } } };
    expect(vnode?.props?.text?.literalString).to.equal('立即购买');
  });
});
