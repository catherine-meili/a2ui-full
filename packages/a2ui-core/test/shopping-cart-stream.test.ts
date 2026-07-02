import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, type RenderMap } from '../src';
import type { A2UIMessage } from '../src/parser';
import type { RenderFunction } from '../src/store';
import shoppingCartDocument from '../mock/shopping-cart.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Image: ((props) => ({ type: 'Image', props })) as RenderFunction,
  Icon: ((props) => ({ type: 'Icon', props })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  List: ((props) => ({ type: 'List', props, children: [] })) as RenderFunction,
  Card: ((props) => ({ type: 'Card', props, children: [] })) as RenderFunction,
  Divider: ((props) => ({ type: 'Divider', props })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
};

function textLiteral(node: { _vnode?: unknown } | undefined): string {
  const vnode = node?._vnode as { props?: { text?: { literalString?: string } } };
  return vnode?.props?.text?.literalString ?? '';
}

describe('shopping cart stream binding', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('should emit dataModelUpdate immediately after beginRendering for stream replay', () => {
    const messages = documentToMessages(shoppingCartDocument as A2UIMessage);
    expect(messages[0].beginRendering).to.exist;
    expect(messages[1].dataModelUpdate?.surfaceId).to.equal('surface-shopping-cart');
    expect(messages[2].surfaceUpdate).to.exist;
    expect(messages.at(-1)?.dataModelUpdate).to.equal(undefined);
  });

  it('should resolve item name after all messages', () => {
    const messages = documentToMessages(shoppingCartDocument as A2UIMessage);

    for (const message of messages) {
      a2uiParser.parseMessage(message);
    }

    const nameNode = a2uiParser.getStore()!.getState().getHydrateNode('item-name-0');
    expect(textLiteral(nameNode)).to.equal('Wireless Headphones Pro');
    expect(a2uiParser.getDataModel()['total']).to.equal('Total: $328.97');
  });

  it('should resolve bound text as soon as the Text component surfaceUpdate arrives', () => {
    const messages = documentToMessages(shoppingCartDocument as A2UIMessage);
    const nameTextIndex = messages.findIndex(
      (m) => m.surfaceUpdate?.components[0]?.id === 'item-name-0',
    );
    expect(nameTextIndex).to.be.greaterThan(1);

    for (let i = 0; i <= nameTextIndex; i += 1) {
      a2uiParser.parseMessage(messages[i]);
    }

    const nameNode = a2uiParser.getStore()!.getState().getHydrateNode('item-name-0');
    expect(textLiteral(nameNode)).to.equal('Wireless Headphones Pro');
  });
});
