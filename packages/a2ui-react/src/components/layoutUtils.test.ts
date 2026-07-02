import assert from 'node:assert/strict';
import React from 'react';
import test from 'node:test';
import { findChildById } from './layoutUtils.js';

test('findChildById resolves child through pick-target wrapper spans', () => {
  const textChild = React.createElement(
    'div',
    { id: 'submit-btn-text' },
    '提交评价',
  );
  const wrapped = React.createElement(
    'span',
    { 'data-a2ui-component-id': 'submit-btn-text', style: { display: 'contents' } },
    textChild,
  );

  const found = findChildById([wrapped], 'submit-btn-text');
  assert.equal(found, textChild);
});

test('findChildById still resolves direct child matches', () => {
  const textChild = React.createElement('div', { id: 'label' }, 'OK');
  assert.equal(findChildById([textChild], 'label'), textChild);
});
