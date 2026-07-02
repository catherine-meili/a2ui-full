import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from 'chai';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

const standardCatalog = JSON.parse(
  readFileSync(join(repoRoot, 'v0_8/json/standard_catalog_definition.json'), 'utf8'),
) as {
  components: Record<string, { properties?: Record<string, unknown> }>;
  styles?: Record<string, unknown>;
};

const rendererCatalog = JSON.parse(
  readFileSync(
    join(repoRoot, 'packages/a2ui-react/catalog/renderer_standard_catalog_v0_8.json'),
    'utf8',
  ),
) as {
  rendererCapabilities: {
    components: string[];
    notSupported: string[];
  };
  components: Record<string, { properties?: Record<string, unknown> }>;
};

describe('A2UI v0.8 styles support audit', () => {
  it('defines surface-level styles only on beginRendering (font, primaryColor), not per catalog component', () => {
    expect(standardCatalog.styles).to.deep.equal({
      font: {
        type: 'string',
        description: 'The primary font for the UI.',
      },
      primaryColor: {
        type: 'string',
        description:
          'The primary UI color as a hexadecimal code (e.g., \'#00BFFF\').',
        pattern: '^#[0-9a-fA-F]{6}$',
      },
    });

    for (const [name, def] of Object.entries(standardCatalog.components)) {
      expect(def.properties ?? {}, `${name} must not define styles`).to.not.have.property(
        'styles',
      );
    }
  });

  it('maps all 18 standard catalog components in a2ui-react renderMap', () => {
    const catalogNames = Object.keys(standardCatalog.components).sort();
    const renderMapSource = readFileSync(
      join(repoRoot, 'packages/a2ui-react/src/components/index.ts'),
      'utf8',
    );
    const renderMapNames = [...renderMapSource.matchAll(/^\s+(\w+):\s*\(props\)/gm)]
      .map((match) => match[1])
      .sort();

    for (const name of catalogNames) {
      expect(renderMapNames, `renderMap missing ${name}`).to.include(name);
    }
    expect(renderMapNames).to.include('StatusBadge');
    expect(renderMapNames).to.include('SectionPanel');
    expect(rendererCatalog.rendererCapabilities.components.sort()).to.deep.equal(
      catalogNames,
    );
  });

  it('documents per-component styles are not in v0.8 protocol', () => {
    const notSupported = rendererCatalog.rendererCapabilities.notSupported.join('\n');
    expect(notSupported).to.include('Per-component styles');
  });

  it('renderer catalog mirrors component props without adding per-component styles', () => {
    for (const name of Object.keys(standardCatalog.components)) {
      const rendererDef = rendererCatalog.components[name];
      expect(rendererDef, `missing renderer catalog entry for ${name}`).to.exist;
      expect(rendererDef.properties ?? {}, `${name} renderer catalog`).to.not.have.property(
        'styles',
      );
    }
  });
});
