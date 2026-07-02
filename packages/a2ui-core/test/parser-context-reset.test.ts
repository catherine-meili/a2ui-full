import { expect } from 'chai';
import {
  init,
  a2uiParser,
  documentToMessages,
  type A2UIMessage,
  type RenderMap,
} from '../src';
import type { RenderFunction } from '../src/store';
import localUpdateButtonDocument from '../mock/local-update-button.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
};

const productCardDocument: A2UIMessage = {
  beginRendering: {
    surfaceId: 'product-detail-card',
    root: 'root-column',
  },
  dataModelUpdate: {
    surfaceId: 'product-detail-card',
    path: '/product',
    contents: [
      { key: 'title', valueString: '测试商品' },
      { key: 'price', valueString: '¥99' },
    ],
  },
  surfaceUpdate: {
    surfaceId: 'product-detail-card',
    components: [
      {
        id: 'root-column',
        component: {
          Column: {
            children: { explicitList: ['title-text'] },
            distribution: 'start',
            alignment: 'stretch',
          },
        },
      },
      {
        id: 'title-text',
        component: {
          Text: {
            text: { path: '/product/title' },
            usageHint: 'h2',
          },
        },
      },
    ],
  },
};

describe('parser context after store.clear()', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('getComponentTree works after clear() when stale context rootId remains', () => {
    for (const message of documentToMessages(localUpdateButtonDocument as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }
    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-column');

    a2uiParser.getStore()!.getState().clear();

    for (const message of documentToMessages(productCardDocument)) {
      a2uiParser.parseMessage(message);
    }

    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-column');
  });

  it('resetContext() after clear() resolves tree via beginRendering root', () => {
    for (const message of documentToMessages(localUpdateButtonDocument as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    a2uiParser.getStore()!.getState().clear();
    a2uiParser.resetContext();

    for (const message of documentToMessages(productCardDocument)) {
      a2uiParser.parseMessage(message);
    }

    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-column');
  });
});
