import { expect } from 'chai';
import {
  getValueAtPath,
  init,
  a2uiParser,
  documentToMessages,
  type RenderMap,
} from '../src';
import type { RenderFunction } from '../src/store';
import modalActionBound from '../mock/modal-action-bound.json';
import type { A2UIMessage } from '../src/parser';

const document = modalActionBound as A2UIMessage & {
  beginRendering: { surfaceId: string; root: string };
  surfaceUpdate: NonNullable<A2UIMessage['surfaceUpdate']>;
  dataModelUpdate: NonNullable<A2UIMessage['dataModelUpdate']>;
};

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
  Modal: ((props) => ({ type: 'Modal', props, children: [] })) as RenderFunction,
};

describe('modal-action-bound mock', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetForNewDocument();
  });

  it('starts with deleteModalOpen false', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }

    const model = a2uiParser.getDataModel('surface-modal-action');
    expect(getValueAtPath(model, '/deleteModalOpen')).to.equal(false);
  });

  it('opens modal via Button localDataModelUpdate action', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }

    const openBtn = document.surfaceUpdate.components.find(
      (c) => c.id === 'open-delete-btn',
    );
    const action = (
      openBtn?.component as {
        Button?: { action?: { dataModelUpdate?: unknown } };
      }
    )?.Button?.action;

    a2uiParser.parseMessage({
      dataModelUpdate: action!.dataModelUpdate as typeof document.dataModelUpdate,
    });

    const model = a2uiParser.getDataModel('surface-modal-action');
    expect(getValueAtPath(model, '/deleteModalOpen')).to.equal(true);
  });

  it('Modal protocol includes openPath binding', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }

    const modalNode = a2uiParser
      .getStore()!
      .getState()
      .getHydrateNode('delete-modal');
    const parsed = JSON.parse(modalNode!.protocal) as {
      component?: { Modal?: { openPath?: { path?: string } } };
    };
    expect(parsed.component?.Modal?.openPath?.path).to.equal(
      '/deleteModalOpen',
    );
  });
});
