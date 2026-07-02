import extendedCatalog from '../../../../v0_8/json/playground_extended_catalog_definition.json';

export const PLAYGROUND_EXTENDED_CATALOG_ID = extendedCatalog.catalogId;

export const STANDARD_CATALOG_ID =
  'https://a2ui.org/specification/v0_8/standard_catalog_definition.json';

/** 随 POST /api/agent 发送，声明 Playground 支持的 catalog（含 StatusBadge） */
export function getPlaygroundA2uiClientCapabilities() {
  return {
    supportedCatalogIds: [STANDARD_CATALOG_ID, PLAYGROUND_EXTENDED_CATALOG_ID],
    inlineCatalogs: [extendedCatalog],
  };
}

export { extendedCatalog as playgroundExtendedCatalogDefinition };
