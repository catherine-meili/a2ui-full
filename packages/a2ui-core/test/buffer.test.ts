import { expect } from 'chai';
import {
  JsonStreamBuffer,
  documentToMessages,
  normalizeToMessages,
  parseJsonDocumentToMessages,
} from '../src/buffer';
import type { A2UIMessage } from '../src/parser';
import mockColumnThreeText from '../mock/column-three-text.json';

describe('JsonStreamBuffer', () => {
  it('should split surfaceUpdate with multiple components into independent messages', () => {
    const doc = mockColumnThreeText as A2UIMessage;
    const messages = documentToMessages(doc);

    expect(messages).to.have.lengthOf(5);
    expect(messages[0].beginRendering?.root).to.equal('root-column');
    expect(
      messages.slice(1).every((msg) => msg.surfaceUpdate?.components.length === 1),
    ).to.be.true;
  });

  it('should emit dataModelUpdate before surfaceUpdate splits when both are present', () => {
    const doc = {
      beginRendering: { surfaceId: 'surface-a', root: 'title' },
      surfaceUpdate: {
        surfaceId: 'surface-a',
        components: [
          {
            id: 'title',
            component: { Text: { text: { path: '/title' }, usageHint: 'h2' } },
          },
        ],
      },
      dataModelUpdate: {
        surfaceId: 'surface-a',
        contents: [{ key: 'title', valueString: 'Hello' }],
      },
    } satisfies A2UIMessage;

    const messages = documentToMessages(doc);
    expect(messages).to.have.lengthOf(3);
    expect(messages[0].beginRendering).to.exist;
    expect(messages[1].dataModelUpdate).to.exist;
    expect(messages[2].surfaceUpdate).to.exist;
  });

  it('should convert complete JSON string to JSONL messages', () => {
    const messages = parseJsonDocumentToMessages(JSON.stringify(mockColumnThreeText));
    expect(messages).to.have.lengthOf(5);
  });

  it('should emit JSONL lines incrementally in jsonl mode', () => {
    const buffer = new JsonStreamBuffer({ mode: 'jsonl' });
    const line1 = '{"beginRendering":{"surfaceId":"surface-column","root":"root-column"}}\n';
    const line2 =
      JSON.stringify({
        surfaceUpdate: {
          surfaceId: 'surface-column',
          components: [
            {
              id: 'root-column',
              component: {
                Column: {
                  children: { explicitList: ['text-1'] },
                  distribution: 'start',
                  alignment: 'stretch',
                },
              },
            },
          ],
        },
      }) + '\n';

    expect(buffer.append(line1.slice(0, 20))).to.deep.equal([]);
    expect(buffer.append(line1.slice(20))).to.have.lengthOf(1);
    expect(buffer.append(line2)).to.have.lengthOf(1);
  });

  it('should buffer incomplete JSON until complete in document mode', () => {
    const source = JSON.stringify(mockColumnThreeText);
    const buffer = new JsonStreamBuffer({ mode: 'document' });
    const chunkSize = 50;
    const emitted: A2UIMessage[] = [];

    for (let offset = 0; offset < source.length; offset += chunkSize) {
      emitted.push(...buffer.append(source.slice(offset, offset + chunkSize)));
    }
    emitted.push(...buffer.flush());

    expect(emitted).to.have.lengthOf(5);
  });

  it('should normalize single surfaceUpdate with one component', () => {
    const message: A2UIMessage = {
      surfaceUpdate: {
        surfaceId: 'surface-column',
        components: [
          {
            id: 'root-column',
            component: {
              Column: {
                children: { explicitList: ['text-1'] },
                distribution: 'start',
                alignment: 'stretch',
              },
            },
          },
        ],
      },
    };

    expect(normalizeToMessages(message)).to.have.lengthOf(1);
  });
});
