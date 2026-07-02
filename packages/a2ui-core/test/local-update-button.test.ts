import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, type RenderMap } from '../src';
import type { RenderFunction } from '../src/store';
import localUpdateButtonDocument from '../mock/local-update-button.json';
import type { A2UIMessage } from '../src/parser';

const document = localUpdateButtonDocument as A2UIMessage & {
  beginRendering: { surfaceId: string; root: string };
  surfaceUpdate: NonNullable<A2UIMessage['surfaceUpdate']>;
  dataModelUpdate: NonNullable<A2UIMessage['dataModelUpdate']>;
};

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
};

describe('local-update-button minimal mock', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('should show initial message then update text after local dataModelUpdate', () => {
    const messages = documentToMessages(document);
    for (const message of messages) {
      a2uiParser.parseMessage(message);
    }

    const readMessageText = (): string | undefined => {
      const node = a2uiParser.getStore()!.getState().getHydrateNode('status-text');
      const vnode = node?._vnode as { props?: { text?: { literalString?: string } } };
      return vnode?.props?.text?.literalString;
    };

    expect(readMessageText()).to.equal('点击按钮更新我');

    const updateBtn = document.surfaceUpdate.components.find(
      (c) => c.id === 'update-btn',
    );
    const action = (
      updateBtn?.component as { Button?: { action?: { dataModelUpdate?: unknown } } }
    )?.Button?.action;

    a2uiParser.parseMessage({
      dataModelUpdate: action!.dataModelUpdate as typeof document.dataModelUpdate,
    });

    expect(readMessageText()).to.equal('已更新！（本地 localDataModelUpdate）');
  });
});
