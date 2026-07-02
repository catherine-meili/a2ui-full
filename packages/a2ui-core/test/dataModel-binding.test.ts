import { expect } from 'chai';
import { init, a2uiParser, documentToMessages, getValueAtPath, type A2UIMessage, type RenderMap } from '../src';
import type { RenderFunction } from '../src/store';
import agentCallbackDocument from '../mock/agent-callback.json';

const mockRenderMap: RenderMap = {
  Text: ((props) => ({ type: 'Text', props })) as RenderFunction,
  Image: ((props) => ({ type: 'Image', props })) as RenderFunction,
  Icon: ((props) => ({ type: 'Icon', props })) as RenderFunction,
  Row: ((props) => ({ type: 'Row', props, children: [] })) as RenderFunction,
  Column: ((props) => ({ type: 'Column', props, children: [] })) as RenderFunction,
};

describe('parser dataModel binding', () => {
  beforeEach(() => {
    const store = init({ renderMap: mockRenderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
  });

  it('should apply dataModelUpdate and refresh bound Text vnode', () => {
    a2uiParser.parseMessage({
      beginRendering: { surfaceId: 'surface-binding', root: 'title' },
    });

    a2uiParser.parseMessage({
      surfaceUpdate: {
        surfaceId: 'surface-binding',
        components: [
          {
            id: 'title',
            component: {
              Text: {
                text: { path: '/title' },
                usageHint: 'h2',
              },
            },
          },
        ],
      },
    });

    let node = a2uiParser.getComponentTree()?.root;
    expect((node?._vnode as { props: { text: { literalString?: string } } }).props.text.literalString).to.equal('');

    a2uiParser.parseMessage({
      dataModelUpdate: {
        surfaceId: 'surface-binding',
        contents: [{ key: 'title', valueString: 'Bound Title' }],
      },
    });

    node = a2uiParser.getComponentTree()?.root;
    expect((node?._vnode as { props: { text: { literalString?: string } } }).props.text.literalString).to.equal(
      'Bound Title',
    );
  });

  it('should resolve bindings when dataModelUpdate arrives before surfaceUpdate messages', () => {
    const messages: A2UIMessage[] = [
      {
        dataModelUpdate: {
          surfaceId: 'surface-binding',
          contents: [{ key: 'title', valueString: 'Preloaded Title' }],
        },
      },
      {
        surfaceUpdate: {
          surfaceId: 'surface-binding',
          components: [
            {
              id: 'title',
              component: {
                Text: {
                  text: { path: '/title' },
                },
              },
            },
          ],
        },
      },
    ];

    for (const message of messages) {
      a2uiParser.parseMessage(message);
    }

    const node = a2uiParser.getComponentTree()?.root;
    expect((node?._vnode as { props: { text: { literalString?: string } } }).props.text.literalString).to.equal(
      'Preloaded Title',
    );
  });

  it('should resolve notification bindings for agent-callback mock', () => {
    for (const message of documentToMessages(agentCallbackDocument as A2UIMessage)) {
      a2uiParser.parseMessage(message);
    }

    const model = a2uiParser.getDataModel('surface-notifications');
    expect(getValueAtPath(model, '/title')).to.equal('通知');
    expect(getValueAtPath(model, '/notif1Icon')).to.equal('mail');

    const titleNode = a2uiParser.getStore()!.getState().getHydrateNode('notif1-title');
    expect(
      (titleNode?._vnode as { props: { text: { literalString?: string } } }).props.text
        .literalString,
    ).to.include('系统消息');

    const iconNode = a2uiParser.getStore()!.getState().getHydrateNode('notif1-icon');
    expect(
      (iconNode?._vnode as { props: { name: { literalString?: string } } }).props.name
        .literalString,
    ).to.equal('mail');
  });

  it('should resolve Image url path binding after dataModelUpdate', () => {
    a2uiParser.parseMessage({
      beginRendering: { surfaceId: 'surface-img', root: 'img' },
    });

    a2uiParser.parseMessage({
      dataModelUpdate: {
        surfaceId: 'surface-img',
        path: '/media',
        contents: [
          {
            key: 'cover',
            valueString: 'https://example.com/cover.jpg',
          },
        ],
      },
    });

    a2uiParser.parseMessage({
      surfaceUpdate: {
        surfaceId: 'surface-img',
        components: [
          {
            id: 'img',
            component: {
              Image: {
                url: { path: '/media/cover' },
                usageHint: 'smallFeature',
              },
            },
          },
        ],
      },
    });

    const node = a2uiParser.getStore()?.getState().getHydrateNode('img');
    expect(
      (node?._vnode as { props: { url: { literalString?: string } } }).props.url
        .literalString,
    ).to.equal('https://example.com/cover.jpg');
  });

  it('should infer dataModelUpdate.surfaceId from beginRendering when omitted', () => {
    a2uiParser.parseMessage({
      beginRendering: { surfaceId: 'surface-inferred', root: 'title' },
    });

    a2uiParser.parseMessage({
      dataModelUpdate: {
        path: '/page',
        contents: [{ key: 'title', valueString: 'Inferred Title' }],
      },
    });

    a2uiParser.parseMessage({
      surfaceUpdate: {
        surfaceId: 'surface-inferred',
        components: [
          {
            id: 'title',
            component: {
              Text: {
                text: { path: '/page/title' },
              },
            },
          },
        ],
      },
    });

    const node = a2uiParser.getStore()?.getState().getHydrateNode('title');
    expect(
      (node?._vnode as { props: { text: { literalString?: string } } }).props.text
        .literalString,
    ).to.equal('Inferred Title');
  });
});
