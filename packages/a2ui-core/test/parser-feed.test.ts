import { expect } from 'chai';
import { init, a2uiParser } from '../src';
import mockColumnThreeText from '../mock/column-three-text.json';
import { documentToMessages } from '../src';
import type { A2UIMessage, RenderMap } from '../src/parser';
import type { ComponentTree } from '../src/treeBuilder';

describe('parser incremental feed', () => {
  const columnThreeTextMessages = documentToMessages(
    mockColumnThreeText as A2UIMessage,
  );

  const renderMap: RenderMap = {
    Text: (props) => ({ type: 'Text', props }),
    Column: (props) => ({ type: 'Column', props }),
  };

  beforeEach(() => {
    a2uiParser.setStore(null);
    a2uiParser.setRenderTree(null);
    a2uiParser.resetStreamBuffer();
  });

  it('should process column-three-text messages incrementally via parseMessage', () => {
    const store = init({ renderMap });
    const logs = [];

    for (let i = 0; i < columnThreeTextMessages.length; i++) {
      const result = a2uiParser.parseMessage(
        columnThreeTextMessages[i] as A2UIMessage,
      );
      logs.push(a2uiParser.createParseStepLog(i + 1, result));
    }

    expect(logs).to.have.lengthOf(5);
    expect(logs[0].messageType).to.equal('beginRendering');
    expect(logs[0].totalComponents).to.equal(0);
    expect(logs[1].componentIds).to.deep.equal(['root-column']);
    expect(logs[4].totalComponents).to.equal(4);
    expect(logs[4].hasComponentTree).to.be.true;

    const tree = a2uiParser.getComponentTree();
    expect(tree?.root.componentId).to.equal('root-column');
    expect(tree?.root.children).to.have.lengthOf(3);
    expect(tree?.root.children.map((node) => node.componentId)).to.deep.equal([
      'text-1',
      'text-2',
      'text-3',
    ]);

    expect(Object.keys(store.getState().hydrateNodeMap)).to.have.lengthOf(4);
  });

  it('should process message array via parseMessages', () => {
    init({ renderMap });
    const results = a2uiParser.parseMessages(
      columnThreeTextMessages as A2UIMessage[],
    );

    expect(results).to.have.lengthOf(5);
    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal(
      'root-column',
    );
  });

  it('should call renderTree after each parseMessage when provided', () => {
    const renderTreeCalls: Array<ComponentTree | null> = [];
    init({
      renderMap,
      renderTree: (tree) => {
        renderTreeCalls.push(tree);
      },
    });

    for (let i = 0; i < columnThreeTextMessages.length; i++) {
      a2uiParser.parseMessage(columnThreeTextMessages[i] as A2UIMessage);
    }

    expect(renderTreeCalls).to.have.lengthOf(5);
    expect(renderTreeCalls[0]).to.be.null;
    expect(renderTreeCalls[4]?.root.componentId).to.equal('root-column');
  });

  it('should set hasMounted false for newly added hydrate nodes', () => {
    init({ renderMap });

    a2uiParser.parseMessage(columnThreeTextMessages[0] as A2UIMessage);
    a2uiParser.parseMessage(columnThreeTextMessages[1] as A2UIMessage);

    const rootNode = a2uiParser.getComponentTree()?.nodes['root-column'];
    expect(rootNode?.hasMounted).to.equal(false);
  });

  it('should mark hydrate node mounted via markHydrateNodeMounted', () => {
    init({ renderMap });

    for (let i = 0; i < columnThreeTextMessages.length; i++) {
      a2uiParser.parseMessage(columnThreeTextMessages[i] as A2UIMessage);
    }

    a2uiParser.markHydrateNodeMounted('text-1');
    expect(
      a2uiParser.getComponentTree()?.nodes['text-1']?.hasMounted,
    ).to.equal(true);
    expect(
      a2uiParser.getComponentTree()?.nodes['text-2']?.hasMounted,
    ).to.equal(false);
  });

  it('should parse stream chunks via parseMessage string overload', () => {
    init({ renderMap });
    const source = JSON.stringify({
      beginRendering: {
        surfaceId: 'surface-column',
        root: 'root-column',
      },
      surfaceUpdate: (mockColumnThreeText as A2UIMessage).surfaceUpdate,
    });

    a2uiParser.resetStreamBuffer('document');
    const mid = Math.floor(source.length / 2);
    expect(a2uiParser.parseMessage(source.slice(0, mid), { bufferMode: 'document' }).results).to
      .have.lengthOf(0);
    expect(a2uiParser.getStreamBufferPending().length).to.be.greaterThan(0);

    const { results } = a2uiParser.parseMessage(source.slice(mid), {
      bufferMode: 'document',
      flush: true,
    });

    expect(results).to.have.lengthOf(5);
    expect(a2uiParser.getComponentTree()?.root.componentId).to.equal('root-column');
  });
});
