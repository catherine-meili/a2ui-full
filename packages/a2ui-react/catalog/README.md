# a2ui-react Renderer Catalog

`renderer_standard_catalog_v0_8.json` mirrors [`v0_8/json/standard_catalog_definition.json`](../../../v0_8/json/standard_catalog_definition.json) for the **18 components** in `a2ui-react` `renderMap`.

**Protocol fields are not removed** when the renderer does not implement them yet. Instead, see `rendererCapabilities.notSupported` (e.g. `children.template` + `dataBinding` on Row/Column/List).

## Regenerate

```bash
node packages/a2ui-react/catalog/generate-renderer-catalog.mjs
```

## catalogId

```
https://a2ui.org/playground/a2ui-react/v0_8/renderer_standard_catalog.json
```
