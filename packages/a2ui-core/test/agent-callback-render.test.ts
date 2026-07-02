import { expect } from 'chai';
import {
  getValueAtPath,
  init,
  a2uiParser,
  documentToMessages,
  type A2UIMessage,
  type RenderMap,
} from '../src';
import type { RenderFunction } from '../src/store';
import agentCallback from '../mock/agent-callback.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  Icon: ((props) => ({ type: 'Icon', props })) as RenderFunction,
  Divider: ((props) => ({ type: 'Divider', props })) as RenderFunction,
  Button: ((props) => ({ type: 'Button', props })) as RenderFunction,
  Modal: ((props) => ({ type: 'Modal', props, children: [] })) as RenderFunction,
};

const document = agentCallback as A2UIMessage & {
  surfaceUpdate: NonNullable<A2UIMessage['surfaceUpdate']>;
};

function textLiteral(componentId: string): string {
  const node = a2uiParser.getStore()?.getState().getHydrateNode(componentId);
  return (
    (node?._vnode as { props?: { text?: { literalString?: string } } })?.props?.text
      ?.literalString ?? ''
  );
}

function iconName(componentId: string): string {
  const node = a2uiParser.getStore()?.getState().getHydrateNode(componentId);
  return (
    (node?._vnode as { props?: { name?: { literalString?: string } } })?.props?.name
      ?.literalString ?? ''
  );
}

describe('agent-callback notification + modal', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetForNewDocument();
  });

  it('renders notification list with bound text and icons', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }

    expect(getValueAtPath(a2uiParser.getDataModel('surface-notifications'), '/title')).to.equal(
      '通知',
    );
    expect(textLiteral('page-title')).to.equal('通知');
    expect(textLiteral('notif1-title')).to.include('系统消息');
    expect(iconName('notif1-icon')).to.equal('mail');
  });

  it('keeps notification bindings after opening delete modal via localDataModelUpdate', () => {
    for (const message of documentToMessages(document)) {
      a2uiParser.parseMessage(message);
    }

    const deleteBtn = document.surfaceUpdate.components.find((c) => c.id === 'delete-btn');
    const action = (
      deleteBtn?.component as {
        Button?: { action?: { dataModelUpdate?: unknown } };
      }
    )?.Button?.action;

    a2uiParser.parseMessage({
      dataModelUpdate: action!.dataModelUpdate as NonNullable<A2UIMessage['dataModelUpdate']>,
    });

    const model = a2uiParser.getDataModel('surface-notifications');
    expect(getValueAtPath(model, '/deleteModalOpen')).to.equal(true);
    expect(getValueAtPath(model, '/title')).to.equal('通知');
    expect(getValueAtPath(model, '/notif1Icon')).to.equal('mail');
    expect(textLiteral('notif1-title')).to.include('系统消息');
    expect(iconName('notif1-icon')).to.equal('mail');
  });
});
