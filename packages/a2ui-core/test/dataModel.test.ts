import { expect } from 'chai';
import {
  applyDataModelUpdate,
  contentsToObject,
  getValueAtPath,
  resolveBindings,
  resolveComponentBindings,
} from '../src/dataModel';
import type { DataEntry } from '../src/parser';

describe('dataModel', () => {
  it('should convert contents adjacency list to object', () => {
    const contents: DataEntry[] = [
      { key: 'name', valueString: 'Wireless Headphones' },
      { key: 'price', valueString: '$199.99' },
    ];

    expect(contentsToObject(contents)).to.deep.equal({
      name: 'Wireless Headphones',
      price: '$199.99',
    });
  });

  it('should merge root-level keys when path is omitted or /', () => {
    const current = { title: '通知', notif1Icon: 'mail', stale: true };
    const next = applyDataModelUpdate(current, {
      surfaceId: 'surface-1',
      contents: [{ key: 'deleteModalOpen', valueBoolean: true }],
    });

    expect(next).to.deep.equal({
      title: '通知',
      notif1Icon: 'mail',
      stale: true,
      deleteModalOpen: true,
    });
  });

  it('should patch nested path without replacing root keys', () => {
    const current = { user: { name: 'Old' }, keep: true };
    const next = applyDataModelUpdate(current, {
      surfaceId: 'surface-1',
      path: '/user',
      contents: [{ key: 'name', valueString: 'New' }],
    });

    expect(next).to.deep.equal({
      user: { name: 'New' },
      keep: true,
    });
  });

  it('should read values by absolute path', () => {
    const model = {
      name: 'Product',
      details: { price: 199.99, active: true },
    };

    expect(getValueAtPath(model, '/name')).to.equal('Product');
    expect(getValueAtPath(model, '/details/price')).to.equal(199.99);
    expect(getValueAtPath(model, '/missing')).to.equal(undefined);
  });

  it('should resolve path bindings in component props', () => {
    const model = {
      name: 'Wireless Headphones Pro',
      price: '$199.99',
    };

    const component = {
      Text: {
        text: { path: '/name' },
        usageHint: 'h3',
      },
    };

    expect(resolveComponentBindings(component, model)).to.deep.equal({
      Text: {
        text: { literalString: 'Wireless Headphones Pro' },
        usageHint: 'h3',
      },
    });
  });

  it('should keep literal bindings unchanged', () => {
    const model = { name: 'Ignored' };
    const binding = { literalString: 'Static' };

    expect(resolveBindings(binding, model)).to.deep.equal(binding);
  });

  it('should convert valueMap entries in contents', () => {
    const contents: DataEntry[] = [
      {
        key: 'user',
        valueMap: [
          { key: 'name', valueString: 'Alice' },
          { key: 'age', valueNumber: 30 },
        ],
      },
    ];

    expect(contentsToObject(contents)).to.deep.equal({
      user: { name: 'Alice', age: 30 },
    });
  });

  it('should convert nested valueMap entries in contents', () => {
    const contents: DataEntry[] = [
      {
        key: 'items',
        valueMap: [
          { key: '0', valueMap: [{ key: 'label', valueString: 'Apple' }] },
          { key: '1', valueMap: [{ key: 'label', valueString: 'Banana' }] },
        ],
      },
    ];

    expect(contentsToObject(contents)).to.deep.equal({
      items: {
        '0': { label: 'Apple' },
        '1': { label: 'Banana' },
      },
    });
    expect(getValueAtPath(contentsToObject(contents), '/items/0/label')).to.equal(
      'Apple',
    );
  });

  it('should resolve number and boolean path bindings', () => {
    const model = { count: 42, active: true };

    expect(
      resolveBindings({ path: '/count' }, model),
    ).to.deep.equal({ literalNumber: 42 });
    expect(
      resolveBindings({ path: '/active' }, model),
    ).to.deep.equal({ literalBoolean: true });
  });
});
