import { expect } from 'chai';
import {
  createA2uiStore,
  a2uiStore,
  ErrorType,
  type HydrateNode,
} from '../src/store';

function makeHydrateNode(
  componentId: string,
  ownerSurfaceId: string,
  protocal = '{}',
): HydrateNode {
  return {
    componentId,
    _vnode: { type: componentId },
    ownerSurfaceId,
    protocal,
  };
}

describe('A2uiStore', () => {
  describe('dataModelMap', () => {
    it('should apply dataModelUpdate into dataModelMap by surfaceId', () => {
      const store = createA2uiStore();

      store.getState().applyDataModelUpdate({
        surfaceId: 'surface-1',
        contents: [{ key: 'title', valueString: 'Hello' }],
      });

      expect(store.getState().getDataModel('surface-1')).to.deep.equal({
        title: 'Hello',
      });
    });

    it('should remove dataModel when removeSurface is called', () => {
      const store = createA2uiStore();
      const rootNode = makeHydrateNode('root-1', 'surface-1');

      store.getState().applyDataModelUpdate({
        surfaceId: 'surface-1',
        contents: [{ key: 'name', valueString: 'Alice' }],
      });
      store.getState().addHydrateNode(rootNode);
      store.getState().addSurface({
        surfaceId: 'surface-1',
        beginrender: false,
        rootNode,
      });

      store.getState().removeSurface('surface-1');

      expect(store.getState().getDataModel('surface-1')).to.equal(undefined);
      expect(store.getState().getSurface('surface-1')).to.equal(undefined);
    });

    it('should clear dataModelMap when clear is called', () => {
      const store = createA2uiStore();

      store.getState().applyDataModelUpdate({
        surfaceId: 'surface-1',
        contents: [{ key: 'x', valueNumber: 1 }],
      });
      store.getState().clear();

      expect(store.getState().dataModelMap).to.deep.equal({});
    });
  });

  describe('createA2uiStore', () => {
    it('should create store with empty initial state', () => {
      const store = createA2uiStore();

      expect(store.getState().surfaceMap).to.deep.equal({});
      expect(store.getState().hydrateNodeMap).to.deep.equal({});
      expect(store.getState().errorMap).to.deep.equal({});
      expect(store.getState().dataModelMap).to.deep.equal({});
      expect(store.getState().renderMap).to.be.null;
    });

    it('should clear all maps when calling clear', () => {
      const store = createA2uiStore();
      const rootNode = makeHydrateNode('root-1', 'surface-1');

      store.getState().addHydrateNode(rootNode);
      store.getState().addSurface({
        surfaceId: 'surface-1',
        beginrender: true,
        rootNode,
      });
      store.getState().addError({
        type: ErrorType.PARE_ERROR,
        content: 'test error',
      });

      store.getState().clear();

      expect(store.getState().surfaceMap).to.deep.equal({});
      expect(store.getState().hydrateNodeMap).to.deep.equal({});
      expect(store.getState().errorMap).to.deep.equal({});
      expect(store.getState().dataModelMap).to.deep.equal({});
      expect(store.getState().renderMap).to.be.null;
    });
  });

  describe('a2uiStore default instance', () => {
    it('should expose getState', () => {
      expect(a2uiStore).to.exist;
      expect(typeof a2uiStore.getState).to.equal('function');
    });
  });

  describe('surfaceMap CRUD', () => {
    it('should add, get, update and remove surface by id', () => {
      const store = createA2uiStore();
      const rootNode = makeHydrateNode('root-1', 'surface-1');
      const surface = {
        surfaceId: 'surface-1',
        beginrender: false,
        rootNode,
      };

      store.getState().addSurface(surface);
      expect(store.getState().getSurface('surface-1')).to.deep.equal(surface);

      store.getState().updateSurface('surface-1', { beginrender: true });
      expect(store.getState().getSurface('surface-1')?.beginrender).to.be.true;

      store.getState().removeSurface('surface-1');
      expect(store.getState().getSurface('surface-1')).to.be.undefined;
    });

    it('should ignore updateSurface for missing surface id', () => {
      const store = createA2uiStore();

      store.getState().updateSurface('missing', { beginrender: true });

      expect(store.getState().surfaceMap).to.deep.equal({});
    });
  });

  describe('hydrateNodeMap CRUD', () => {
    it('should add, get, update and remove hydrate node by id', () => {
      const store = createA2uiStore();
      const node = makeHydrateNode('node-1', 'surface-1', '{"id":"node-1"}');

      store.getState().addHydrateNode(node);
      expect(store.getState().getHydrateNode('node-1')).to.deep.equal(node);

      store.getState().updateHydrateNode('node-1', {
        protocal: '{"id":"node-1","updated":true}',
      });
      expect(store.getState().getHydrateNode('node-1')?.protocal).to.equal(
        '{"id":"node-1","updated":true}',
      );

      store.getState().removeHydrateNode('node-1');
      expect(store.getState().getHydrateNode('node-1')).to.be.undefined;
    });

    it('should sync surface rootNode when root hydrate node is updated', () => {
      const store = createA2uiStore();
      const rootNode = makeHydrateNode('root-1', 'surface-1');

      store.getState().addHydrateNode(rootNode);
      store.getState().addSurface({
        surfaceId: 'surface-1',
        beginrender: true,
        rootNode,
      });

      store.getState().updateHydrateNode('root-1', {
        protocal: '{"updated":true}',
      });

      expect(store.getState().getSurface('surface-1')?.rootNode.protocal).to.equal(
        '{"updated":true}',
      );
    });
  });

  describe('removeSurface', () => {
    it('should remove surface and related hydrate nodes only', () => {
      const store = createA2uiStore();
      const node1 = makeHydrateNode('text-1', 'surface-a');
      const node2 = makeHydrateNode('text-2', 'surface-a');
      const node3 = makeHydrateNode('text-3', 'surface-b');

      store.getState().addHydrateNode(node1);
      store.getState().addHydrateNode(node2);
      store.getState().addHydrateNode(node3);
      store.getState().addSurface({
        surfaceId: 'surface-a',
        beginrender: false,
        rootNode: node1,
      });

      store.getState().removeSurface('surface-a');

      expect(store.getState().getSurface('surface-a')).to.be.undefined;
      expect(store.getState().getHydrateNode('text-1')).to.be.undefined;
      expect(store.getState().getHydrateNode('text-2')).to.be.undefined;
      expect(store.getState().getHydrateNode('text-3')).to.exist;
    });
  });

  describe('errorMap CRUD', () => {
    it('should add, get, update, remove and list errors by id', () => {
      const store = createA2uiStore();
      const error = {
        type: ErrorType.PARE_ERROR,
        content: 'parse failed',
      };

      const errorId = store.getState().addError(error);
      expect(errorId).to.be.a('string');
      expect(store.getState().getError(errorId)).to.deep.equal(error);
      expect(store.getState().getErrors()).to.have.length(1);

      store.getState().updateError(errorId, { content: 'updated message' });
      expect(store.getState().getError(errorId)?.content).to.equal('updated message');

      store.getState().removeError(errorId);
      expect(store.getState().getError(errorId)).to.be.undefined;
      expect(store.getState().getErrors()).to.have.length(0);
    });

    it('should ignore updateError for missing error id', () => {
      const store = createA2uiStore();

      store.getState().updateError('missing', { content: 'noop' });

      expect(store.getState().errorMap).to.deep.equal({});
    });
  });
});
