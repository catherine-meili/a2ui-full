import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBooleanPathDataModelUpdate,
  normalizeOpenPathBinding,
} from './modalUtils';

describe('modalUtils', () => {
  it('normalizeOpenPathBinding accepts string paths', () => {
    assert.deepEqual(normalizeOpenPathBinding('/deleteModalOpen'), {
      path: '/deleteModalOpen',
    });
  });

  it('buildBooleanPathDataModelUpdate for root-level path', () => {
    assert.deepEqual(
      buildBooleanPathDataModelUpdate('surface-1', '/deleteModalOpen', true),
      {
        surfaceId: 'surface-1',
        contents: [{ key: 'deleteModalOpen', valueBoolean: true }],
      },
    );
  });

  it('buildBooleanPathDataModelUpdate for nested path', () => {
    assert.deepEqual(
      buildBooleanPathDataModelUpdate('surface-1', '/ui/deleteModalOpen', false),
      {
        surfaceId: 'surface-1',
        path: '/ui',
        contents: [{ key: 'deleteModalOpen', valueBoolean: false }],
      },
    );
  });
});
