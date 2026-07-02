import { expect } from 'chai';
import { readFileSync } from 'fs';
import {
  init,
  a2uiParser,
  documentToMessages,
  type A2UIMessage,
  type ComponentTree,
  type RenderMap,
  type TreeNode,
} from '../src';
import {
  BINDING_PROFILE_SURFACE_ID,
  bindingProfileDocument,
  bindingProfileMessages,
} from '../src/mock/registry.js';
import { mockPath } from './mockPath.js';

type TextVnode = {
  type: string;
  props: { text: { literalString?: string } };
};

const renderMap: RenderMap = {
  Text: (props) => ({ type: 'Text', props }),
  Column: (props) => ({ type: 'Column', props }),
};

function textLiteral(node: TreeNode | undefined): string {
  return (node?._vnode as TextVnode | undefined)?.props?.text?.literalString ?? '';
}

function findNode(root: TreeNode, componentId: string): TreeNode | undefined {
  if (root.componentId === componentId) return root;
  for (const child of root.children) {
    const found = findNode(child, componentId);
    if (found) return found;
  }
  return undefined;
}

function collectTextLiterals(tree: ComponentTree): Record<string, string> {
  const result: Record<string, string> = {};

  function walk(node: TreeNode): void {
    if ((node._vnode as TextVnode | undefined)?.type === 'Text') {
      result[node.componentId] = textLiteral(node);
    }
    node.children.forEach(walk);
  }

  walk(tree.root);
  return result;
}

describe('parser dataModel integration (binding-profile protocol)', () => {
  let store: ReturnType<typeof init>;

  beforeEach(() => {
    store = init({ renderMap });
    a2uiParser.setStore(store);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetStreamBuffer();
  });

  it('should parse binding-profile.json document via documentToMessages', () => {
    const doc = JSON.parse(
      readFileSync(mockPath('binding-profile.json'), 'utf-8'),
    ) as A2UIMessage;

    const messages = documentToMessages(doc);
    expect(messages).to.have.lengthOf(6);
    expect(messages[0].beginRendering?.surfaceId).to.equal(BINDING_PROFILE_SURFACE_ID);
    expect(messages[1]?.dataModelUpdate?.contents).to.have.lengthOf(2);
  });

  it('should sync dataModelUpdate to store then resolve all bound Text vnodes', () => {
    for (const message of bindingProfileMessages) {
      a2uiParser.parseMessage(message);
    }

    const dataModel = store.getState().getDataModel(BINDING_PROFILE_SURFACE_ID);

    expect(dataModel).to.deep.equal({
      name: 'Alice Chen',
      email: 'alice@example.com',
    });
    expect(a2uiParser.getDataModel()).to.deep.equal(dataModel);

    const tree = a2uiParser.getComponentTree();
    expect(tree?.root.componentId).to.equal('root-column');
    expect(tree?.root.children).to.have.lengthOf(3);

    expect(collectTextLiterals(tree!)).to.deep.equal({
      'header-text': 'User Profile',
      'name-text': 'Alice Chen',
      'email-text': 'alice@example.com',
    });
  });

  it('should refresh bound nodes when dataModelUpdate replaces model with updated email', () => {
    for (const message of bindingProfileMessages) {
      a2uiParser.parseMessage(message);
    }

    a2uiParser.parseMessage({
      dataModelUpdate: {
        surfaceId: BINDING_PROFILE_SURFACE_ID,
        contents: [
          { key: 'name', valueString: 'Alice Chen' },
          { key: 'email', valueString: 'alice.new@example.com' },
        ],
      },
    });

    expect(store.getState().getDataModel(BINDING_PROFILE_SURFACE_ID)).to.deep.equal({
      name: 'Alice Chen',
      email: 'alice.new@example.com',
    });

    const tree = a2uiParser.getComponentTree()!;
    expect(textLiteral(findNode(tree.root, 'header-text'))).to.equal('User Profile');
    expect(textLiteral(findNode(tree.root, 'name-text'))).to.equal('Alice Chen');
    expect(textLiteral(findNode(tree.root, 'email-text'))).to.equal(
      'alice.new@example.com',
    );
  });

  it('should apply nested path patch in store and refresh bound nodes', () => {
    a2uiParser.parseMessage({
      beginRendering: { surfaceId: BINDING_PROFILE_SURFACE_ID, root: 'name-text' },
    });
    a2uiParser.parseMessage({
      surfaceUpdate: {
        surfaceId: BINDING_PROFILE_SURFACE_ID,
        components: [
          {
            id: 'name-text',
            component: {
              Text: { text: { path: '/user/name' } },
            },
          },
        ],
      },
    });

    a2uiParser.parseMessage({
      dataModelUpdate: {
        surfaceId: BINDING_PROFILE_SURFACE_ID,
        contents: [{ key: 'user', valueMap: [{ key: 'name', valueString: 'Bob' }] }],
      },
    });

    expect(textLiteral(a2uiParser.getComponentTree()?.root)).to.equal('Bob');

    a2uiParser.parseMessage({
      dataModelUpdate: {
        surfaceId: BINDING_PROFILE_SURFACE_ID,
        path: '/user',
        contents: [{ key: 'name', valueString: 'Carol' }],
      },
    });

    expect(store.getState().getDataModel(BINDING_PROFILE_SURFACE_ID)).to.deep.equal({
      user: { name: 'Carol' },
    });
    expect(textLiteral(a2uiParser.getComponentTree()?.root)).to.equal('Carol');
  });

  it('should parse binding-profile JSON document via document buffer', () => {
    const json = readFileSync(
      mockPath('binding-profile.json'),
      'utf-8',
    );

    a2uiParser.resetStreamBuffer('document');
    const { results } = a2uiParser.parseMessage(json, { bufferMode: 'document' });

    expect(results).to.have.lengthOf(6);
    expect(results[1]?.dataModelUpdate).to.exist;
    expect(results.at(-1)?.componentTree).to.exist;

    const finalTree = a2uiParser.getComponentTree()!;
    expect(collectTextLiterals(finalTree)).to.deep.equal({
      'header-text': 'User Profile',
      'name-text': 'Alice Chen',
      'email-text': 'alice@example.com',
    });
  });

  it('should stream binding-profile JSON bytes via document bufferMode', () => {
    const json = readFileSync(
      mockPath('binding-profile.json'),
      'utf-8',
    );

    a2uiParser.resetStreamBuffer('document');
    let offset = 0;
    const chunkSize = 48;
    const allResults = [];

    while (offset < json.length) {
      const chunk = json.slice(offset, offset + chunkSize);
      offset += chunkSize;
      const { results } = a2uiParser.parseMessage(chunk, { bufferMode: 'document' });
      allResults.push(...results);
    }

    const { results: flushResults } = a2uiParser.parseMessage('', {
      flush: true,
      bufferMode: 'document',
    });
    allResults.push(...flushResults);

    expect(allResults.length).to.be.greaterThan(0);
    expect(a2uiParser.getDataModel()).to.deep.equal({
      name: 'Alice Chen',
      email: 'alice@example.com',
    });
    expect(collectTextLiterals(a2uiParser.getComponentTree()!)).to.deep.equal({
      'header-text': 'User Profile',
      'name-text': 'Alice Chen',
      'email-text': 'alice@example.com',
    });
  });

  it('should clear data model when deleteSurface is parsed', () => {
    for (const message of bindingProfileMessages) {
      a2uiParser.parseMessage(message);
    }

    a2uiParser.parseMessage({
      deleteSurface: { surfaceId: BINDING_PROFILE_SURFACE_ID },
    });

    expect(store.getState().getDataModel(BINDING_PROFILE_SURFACE_ID)).to.equal(undefined);
    expect(Object.keys(store.getState().hydrateNodeMap)).to.have.lengthOf(0);
  });

  it('should preserve protocal with path bindings after dataModelUpdate refresh', () => {
    for (const message of bindingProfileMessages) {
      a2uiParser.parseMessage(message);
    }

    const nameNode = store.getState().getHydrateNode('name-text')!;

    expect(JSON.parse(nameNode.protocal).component.Text.text).to.deep.equal({
      path: '/name',
    });
    expect(textLiteral(findNode(a2uiParser.getComponentTree()!.root, 'name-text'))).to.equal(
      'Alice Chen',
    );
  });

  it('should match binding-profile document fixture end-to-end', () => {
    const messages = documentToMessages(bindingProfileDocument as A2UIMessage);
    a2uiParser.parseMessages(messages);

    expect(a2uiParser.getDataModel()).to.deep.equal({
      name: 'Alice Chen',
      email: 'alice@example.com',
    });
    expect(a2uiParser.getComponentTree()?.root.children.map((n) => n.componentId)).to.deep.equal([
      'header-text',
      'name-text',
      'email-text',
    ]);
  });
});
