import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildA2uiDocumentSchema,
  loadPlaygroundExtendedCatalog,
} from '../src/agent/prompts/loadSchema.js';

test('playground extended catalog defines StatusBadge and SectionPanel', () => {
  const catalog = loadPlaygroundExtendedCatalog();
  const components = catalog.components as Record<string, unknown>;
  assert.ok(components.StatusBadge);
  assert.ok(components.SectionPanel);
});

test('buildA2uiDocumentSchema includes custom components in surfaceUpdate', () => {
  const schema = buildA2uiDocumentSchema() as {
    properties: {
      surfaceUpdate: {
        properties: {
          components: {
            items: {
              properties: {
                component: {
                  properties: Record<string, unknown>;
                };
              };
            };
          };
        };
      };
    };
  };

  const componentProps =
    schema.properties.surfaceUpdate.properties.components.items.properties.component
      .properties;

  assert.ok(componentProps.StatusBadge);
  assert.ok(componentProps.SectionPanel);
  assert.ok(componentProps.Text);
});
