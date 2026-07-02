#!/usr/bin/env node
/**
 * Regenerate renderer_standard_catalog_v0_8.json.
 * Component schemas are copied verbatim from standard_catalog_definition.json;
 * runtime gaps are documented in rendererCapabilities only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const standard = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'v0_8/json/standard_catalog_definition.json'), 'utf8'),
);

const RENDER_MAP = [
  'Text',
  'Image',
  'Icon',
  'Video',
  'AudioPlayer',
  'Row',
  'Column',
  'List',
  'Card',
  'Tabs',
  'Divider',
  'Modal',
  'Button',
  'CheckBox',
  'TextField',
  'DateTimeInput',
  'MultipleChoice',
  'Slider',
];

const components = {};
for (const name of RENDER_MAP) {
  if (!standard.components[name]) {
    throw new Error(`Missing standard component: ${name}`);
  }
  components[name] = structuredClone(standard.components[name]);
}

components.Text.properties.text.description =
  'The text content to display. literalString or path (e.g. /doc/title). a2ui-react renders plain text only; Markdown from the standard catalog is not interpreted.';

const catalog = {
  $schema: '../../../v0_8/json/catalog_description_schema.json',
  catalogId:
    'https://a2ui.org/playground/a2ui-react/v0_8/renderer_standard_catalog.json',
  title: 'A2UI React Renderer — Standard Catalog (v0.8)',
  description:
    'Catalog aligned with standard_catalog_definition.json for all 18 components in a2ui-react renderMap. Runtime support gaps are documented in rendererCapabilities, not by removing protocol fields.',
  basedOn: 'https://a2ui.org/specification/v0_8/standard_catalog_definition.json',
  rendererCapabilities: {
    package: 'a2ui-react',
    renderMapEntry: 'packages/a2ui-react/src/components/index.ts',
    components: RENDER_MAP,
    sdk: {
      parser: 'a2ui-core',
      dataModelStore: 'store.dataModelMap per surfaceId',
      pathBindingResolution:
        'parse-time in parser.renderComponent via resolveComponentBindings',
      dataModelUpdate: true,
      refreshVnodeOnDataModelUpdate: true,
    },
    supported: {
      explicitListChildren: true,
      pathBindings: [
        'literalString',
        'literalBoolean',
        'literalNumber',
        'literalArray',
        'path',
      ],
      nestedValueMapInDataModel: true,
      buttonAction: "window CustomEvent 'a2ui:action' with { name, context }",
      streamFadeOnNewNodes: true,
    },
    partialSupport: {
      formControls:
        'CheckBox, TextField, DateTimeInput, Slider, MultipleChoice: initial values from bindings; local React state; no clientToServer write-back',
      buttonActionContext:
        'action.context path bindings are not auto-resolved from store at click time',
    },
    notSupported: [
      'Row/Column/List children.template + dataBinding (dynamic child expansion in treeBuilder)',
      'Text Markdown formatting',
      'beginRendering.styles theming (schema retained; not applied by renderer)',
      'Modal context path injection',
      'relative path binding within template item scope',
    ],
  },
  components,
  styles: standard.styles,
};

const outPath = path.join(__dirname, 'renderer_standard_catalog_v0_8.json');
fs.writeFileSync(outPath, `${JSON.stringify(catalog, null, 2)}\n`);

for (const container of ['Row', 'Column', 'List']) {
  const aligned =
    JSON.stringify(standard.components[container]) ===
    JSON.stringify(catalog.components[container]);
  console.log(`${container} aligned with standard: ${aligned}`);
}
