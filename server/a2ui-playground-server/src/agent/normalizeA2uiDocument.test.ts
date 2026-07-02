import assert from 'node:assert/strict';
import test from 'node:test';
import type { A2UIMessage } from 'a2ui-core';
import {
  ensureButtonChildComponents,
  normalizeA2uiDocument,
  normalizeComponentObject,
  resolveDocumentSurfaceId,
} from './normalizeA2uiDocument.js';

test('resolveDocumentSurfaceId prefers beginRendering', () => {
  const doc: A2UIMessage = {
    beginRendering: { surfaceId: 's-begin', root: 'root' },
    surfaceUpdate: { surfaceId: 's-surface', components: [] },
  };
  assert.equal(resolveDocumentSurfaceId(doc), 's-begin');
});

test('normalizeA2uiDocument fills missing dataModelUpdate.surfaceId', () => {
  const doc: A2UIMessage = {
    beginRendering: { surfaceId: 'shopping-card', root: 'root-column' },
    dataModelUpdate: {
      path: '/product',
      contents: [{ key: 'name', valueString: '耳机' }],
    },
    surfaceUpdate: {
      surfaceId: 'shopping-card',
      components: [
        {
          id: 'root-column',
          component: { Column: { children: { explicitList: [] } } },
        },
      ],
    },
  };

  const normalized = normalizeA2uiDocument(doc);
  assert.equal(normalized.dataModelUpdate?.surfaceId, 'shopping-card');
  assert.equal(normalized.surfaceUpdate?.surfaceId, 'shopping-card');
  assert.equal(normalized.beginRendering?.surfaceId, 'shopping-card');
});

test('normalizeComponentObject merges misplaced Button.primary', () => {
  const fixed = normalizeComponentObject({
    Button: {
      child: 'buy-text',
      action: { name: 'buyNow', context: [] },
    },
    primary: true,
  });

  assert.deepEqual(fixed, {
    Button: {
      child: 'buy-text',
      action: { name: 'buyNow', context: [] },
      primary: true,
    },
  });
});

test('normalizeA2uiDocument fixes Button.primary on all components', () => {
  const doc: A2UIMessage = {
    beginRendering: { surfaceId: 's1', root: 'btn' },
    surfaceUpdate: {
      surfaceId: 's1',
      components: [
        {
          id: 'btn',
          component: {
            Button: { child: 'label', action: { name: 'go', context: [] } },
            primary: true,
          },
        },
      ],
    },
  };

  const normalized = normalizeA2uiDocument(doc);
  const component = normalized.surfaceUpdate?.components[0]?.component as {
    Button?: { primary?: boolean };
  };
  assert.equal(component.Button?.primary, true);
  assert.equal('primary' in (normalized.surfaceUpdate?.components[0]?.component ?? {}), false);
});

test('normalizeA2uiDocument uses fallbackSurfaceId for refine patches', () => {
  const doc: A2UIMessage = {
    dataModelUpdate: {
      path: '/page',
      contents: [{ key: 'title', valueString: '新标题' }],
    },
  };

  const normalized = normalizeA2uiDocument(doc, { fallbackSurfaceId: 'existing-surface' });
  assert.equal(normalized.dataModelUpdate?.surfaceId, 'existing-surface');
});

test('ensureButtonChildComponents adds missing Text label for addToCart', () => {
  const components = ensureButtonChildComponents([
    {
      id: 'add-to-cart-button',
      component: {
        Button: {
          child: 'add-to-cart-text',
          primary: true,
          action: {
            name: 'addToCart',
            context: [{ key: 'productId', value: { literalString: 'SKU-001' } }],
          },
        },
      },
    },
  ]);

  assert.equal(components.length, 2);
  const label = components.find((entry) => entry.id === 'add-to-cart-text');
  assert.ok(label);
  const text = (label!.component as { Text?: { text?: { literalString?: string } } }).Text?.text
    ?.literalString;
  assert.equal(text, '加入购物车');
});

test('normalizeA2uiDocument auto-adds Button child Text when LLM omits it', () => {
  const doc: A2UIMessage = {
    beginRendering: { surfaceId: 'surface-product', root: 'root-card' },
    surfaceUpdate: {
      surfaceId: 'surface-product',
      components: [
        {
          id: 'add-to-cart-button',
          component: {
            Button: {
              child: 'add-to-cart-text',
              primary: true,
              action: { name: 'addToCart', context: [] },
            },
          },
        },
      ],
    },
  };

  const normalized = normalizeA2uiDocument(doc);
  const label = normalized.surfaceUpdate?.components.find(
    (entry) => entry.id === 'add-to-cart-text',
  );
  assert.ok(label);
  assert.equal(
    (label!.component as { Text?: { text?: { literalString?: string } } }).Text?.text
      ?.literalString,
    '加入购物车',
  );
});
