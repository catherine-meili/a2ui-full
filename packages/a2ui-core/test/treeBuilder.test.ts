import { expect } from 'chai';
import { readFileSync } from 'fs';
import { buildComponentTree, extractChildIds } from '../src/treeBuilder';
import type { HydrateNode } from '../src/store';
import { mockPath } from './mockPath.js';

describe('treeBuilder', () => {
  describe('extractChildIds', () => {
    it('should extract explicitList from Column protocol', () => {
      const protocal = JSON.stringify({
        id: 'root-column',
        component: {
          Column: {
            children: {
              explicitList: ['text-1', 'text-2', 'text-3'],
            },
          },
        },
      });

      expect(extractChildIds(protocal)).to.deep.equal(['text-1', 'text-2', 'text-3']);
    });

    it('should return empty array for leaf Text protocol', () => {
      const protocal = JSON.stringify({
        id: 'text-1',
        component: {
          Text: {
            text: { literalString: 'hello' },
          },
        },
      });

      expect(extractChildIds(protocal)).to.deep.equal([]);
    });

    it('should extract child from Card protocol', () => {
      const protocal = JSON.stringify({
        id: 'root',
        component: {
          Card: {
            child: 'main-column',
          },
        },
      });

      expect(extractChildIds(protocal)).to.deep.equal(['main-column']);
    });

    it('should extract tabItems children from Tabs protocol', () => {
      const protocal = JSON.stringify({
        id: 'tabs',
        component: {
          Tabs: {
            tabItems: [
              { title: { literalString: 'Profile' }, child: 'profile-panel' },
              { title: { literalString: 'Settings' }, child: 'settings-panel' },
            ],
          },
        },
      });

      expect(extractChildIds(protocal)).to.deep.equal([
        'profile-panel',
        'settings-panel',
      ]);
    });

    it('should extract entry and content children from Modal protocol', () => {
      const protocal = JSON.stringify({
        id: 'modal',
        component: {
          Modal: {
            entryPointChild: 'open-btn',
            contentChild: 'modal-content',
          },
        },
      });

      expect(extractChildIds(protocal)).to.deep.equal([
        'open-btn',
        'modal-content',
      ]);
    });
  });

  describe('buildComponentTree', () => {
    it('should assemble Column parent with three Text children', () => {
      const mock = JSON.parse(
        readFileSync(mockPath('column-three-text.json'), 'utf-8'),
      );

      const hydrateNodes: HydrateNode[] = mock.surfaceUpdate.components.map(
        (component: { id: string; component: Record<string, unknown> }) => ({
          componentId: component.id,
          _vnode: {},
          ownerSurfaceId: mock.surfaceUpdate.surfaceId,
          protocal: JSON.stringify(component),
        }),
      );

      const tree = buildComponentTree(hydrateNodes, mock.beginRendering.root);

      expect(tree.root.componentId).to.equal('root-column');
      expect(tree.root.childIds).to.deep.equal(['text-1', 'text-2', 'text-3']);
      expect(tree.root.children).to.have.lengthOf(3);
      expect(tree.root.children[0].componentId).to.equal('text-1');
      expect(tree.root.children[1].componentId).to.equal('text-2');
      expect(tree.root.children[2].componentId).to.equal('text-3');
      expect(tree.root.children.every((node) => node.children.length === 0)).to.be.true;
      expect(Object.keys(tree.nodes)).to.have.lengthOf(4);
    });

    it('should assemble multi-level nested Column/Row tree', () => {
      const mock = JSON.parse(
        readFileSync(mockPath('nested-layout.json'), 'utf-8'),
      );

      const hydrateNodes: HydrateNode[] = mock.surfaceUpdate.components.map(
        (component: { id: string; component: Record<string, unknown> }) => ({
          componentId: component.id,
          _vnode: {},
          ownerSurfaceId: mock.surfaceUpdate.surfaceId,
          protocal: JSON.stringify(component),
        }),
      );

      const tree = buildComponentTree(hydrateNodes, mock.beginRendering.root);

      expect(tree.root.componentId).to.equal('root-column');
      expect(tree.root.children.map((node) => node.componentId)).to.deep.equal([
        'header-text',
        'main-row',
        'stats-row',
        'footer-text',
      ]);

      const mainRow = tree.nodes['main-row'];
      expect(mainRow.childIds).to.deep.equal(['left-column', 'right-column']);
      expect(mainRow.children[0].componentId).to.equal('left-column');
      expect(mainRow.children[1].componentId).to.equal('right-column');

      const leftColumn = tree.nodes['left-column'];
      expect(leftColumn.children.map((node) => node.componentId)).to.deep.equal([
        'left-title',
        'left-body',
      ]);

      const statsRow = tree.nodes['stats-row'];
      expect(statsRow.children).to.have.lengthOf(3);
      expect(statsRow.children.every((node) => node.children.length === 0)).to.be.true;

      expect(Object.keys(tree.nodes)).to.have.lengthOf(14);
    });
  });
});
