import assert from 'node:assert/strict';
import test from 'node:test';
import { loadMockDocument } from '../mockCatalog.js';
import { extractButtonChildPattern, formatButtonChildPatternSection } from './promptPatterns.js';

test('extractButtonChildPattern finds Button + Text pair from local-update-button mock', () => {
  const doc = loadMockDocument('local-update-button');
  const pattern = extractButtonChildPattern(doc);

  assert.ok(pattern);
  assert.equal(pattern!.length, 2);
  assert.equal(pattern![0].id, 'update-btn');
  assert.equal((pattern![0].component.Button as { child?: string }).child, 'update-btn-label');
  assert.equal(pattern![1].id, 'update-btn-label');
  assert.ok(pattern![1].component.Text);
});

test('formatButtonChildPatternSection mentions mock source without hardcoding ecommerce', () => {
  const doc = loadMockDocument('local-update-button');
  const section = formatButtonChildPatternSection(
    extractButtonChildPattern(doc),
    'local-update-button',
  );

  assert.match(section, /local-update-button/);
  assert.match(section, /update-btn-label/);
  assert.doesNotMatch(section, /addToCart|加入购物车/);
});
