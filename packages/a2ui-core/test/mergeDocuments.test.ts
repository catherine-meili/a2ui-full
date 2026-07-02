import { expect } from 'chai';
import localUpdateButtonDocument from '../mock/local-update-button.json';
import {
  mergeA2uiDocuments,
  mergeMessagesToDocument,
  type A2UIMessage,
} from '../src';

const baseDocument = localUpdateButtonDocument as A2UIMessage;

describe('mergeA2uiDocuments', () => {
  it('merges changed Text component by id without dropping siblings', () => {
    const delta: A2UIMessage = {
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
    };

    const merged = mergeA2uiDocuments(baseDocument, delta);
    const ids = merged.surfaceUpdate?.components.map((c) => c.id) ?? [];
    expect(ids).to.include.members([
      'root-column',
      'status-text',
      'update-btn',
      'update-btn-label',
    ]);

    const label = merged.surfaceUpdate?.components.find(
      (c) => c.id === 'update-btn-label',
    );
    expect(
      (label?.component as { Text?: { text?: { literalString?: string } } })
        ?.Text?.text?.literalString,
    ).to.equal('立即购买');
  });

  it('merges dataModelUpdate contents by key', () => {
    const delta: A2UIMessage = {
      dataModelUpdate: {
        surfaceId: 'surface-local-update',
        contents: [{ key: 'message', valueString: '新文案' }],
      },
    };

    const merged = mergeA2uiDocuments(baseDocument, delta);
    expect(merged.dataModelUpdate?.contents).to.deep.equal([
      { key: 'message', valueString: '新文案' },
    ]);
  });

  it('folds JSONL delta messages into one document', () => {
    const deltaMessages: A2UIMessage[] = [
      {
        surfaceUpdate: {
          surfaceId: 'surface-local-update',
          components: [
            {
              id: 'update-btn-label',
              component: {
                Text: {
                  text: { literalString: '提交订单' },
                  usageHint: 'body',
                },
              },
            },
          ],
        },
      },
      {
        dataModelUpdate: {
          surfaceId: 'surface-local-update',
          contents: [{ key: 'message', valueString: '订单已更新' }],
        },
      },
    ];

    const merged = mergeA2uiDocuments(
      baseDocument,
      mergeMessagesToDocument(deltaMessages),
    );
    const label = merged.surfaceUpdate?.components.find(
      (c) => c.id === 'update-btn-label',
    );
    expect(
      (label?.component as { Text?: { text?: { literalString?: string } } })
        ?.Text?.text?.literalString,
    ).to.equal('提交订单');
    expect(merged.dataModelUpdate?.contents[0]?.valueString).to.equal('订单已更新');
  });

  it('replaces base document when delta uses new surfaceId and deleteSurface', () => {
    const weatherBase: A2UIMessage = {
      beginRendering: { surfaceId: 'weather_card_surface', root: 'weather_card_root' },
      surfaceUpdate: {
        surfaceId: 'weather_card_surface',
        components: [
          {
            id: 'weather_card_root',
            component: { Card: { child: 'weather_content' } },
          },
          {
            id: 'weather_content',
            component: {
              Text: { text: { literalString: '晴 21~34°C' }, usageHint: 'h2' },
            },
          },
        ],
      },
    };

    const shoppingDelta: A2UIMessage = {
      beginRendering: { surfaceId: 'shopping_card_surface', root: 'shopping_root' },
      surfaceUpdate: {
        surfaceId: 'shopping_card_surface',
        components: [
          {
            id: 'shopping_root',
            component: { Card: { child: 'product_title' } },
          },
          {
            id: 'product_title',
            component: {
              Text: { text: { literalString: '无线蓝牙耳机' }, usageHint: 'h3' },
            },
          },
        ],
      },
      deleteSurface: { surfaceId: 'weather_card_surface' },
    };

    const merged = mergeA2uiDocuments(weatherBase, shoppingDelta);
    const ids = merged.surfaceUpdate?.components.map((c) => c.id) ?? [];

    expect(ids).to.deep.equal(['shopping_root', 'product_title']);
    expect(merged.beginRendering?.surfaceId).to.equal('shopping_card_surface');
    expect(merged.deleteSurface?.surfaceId).to.equal('weather_card_surface');
  });
});
