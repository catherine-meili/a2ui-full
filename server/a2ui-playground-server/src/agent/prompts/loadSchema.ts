import { readFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

let cachedMessageSchema: Record<string, unknown> | null = null;
let cachedPlaygroundExtendedCatalog: Record<string, unknown> | null = null;

export const PLAYGROUND_EXTENDED_CATALOG_ID =
  'https://a2ui.org/playground/catalog/v0_8/extended.json';

/** 解析 v0_8 A2UI JSON Schema 路径 */
export function resolveA2uiSchemaPath(): string {
  const candidates = [
    join(process.cwd(), 'v0_8/json/server_to_client_with_standard_catalog.json'),
    join(process.cwd(), '../../v0_8/json/server_to_client_with_standard_catalog.json'),
    join(
      __dirname,
      '../../../../../v0_8/json/server_to_client_with_standard_catalog.json',
    ),
  ];

  for (const path of candidates) {
    if (existsSync(path)) return path;
  }

  throw new Error(
    '找不到 v0_8/json/server_to_client_with_standard_catalog.json — 请在仓库根目录启动服务',
  );
}

export function resolvePlaygroundExtendedCatalogPath(): string {
  const candidates = [
    join(process.cwd(), 'v0_8/json/playground_extended_catalog_definition.json'),
    join(process.cwd(), '../../v0_8/json/playground_extended_catalog_definition.json'),
    join(
      __dirname,
      '../../../../../v0_8/json/playground_extended_catalog_definition.json',
    ),
  ];

  for (const path of candidates) {
    if (existsSync(path)) return path;
  }

  throw new Error(
    '找不到 v0_8/json/playground_extended_catalog_definition.json — 请在仓库根目录启动服务',
  );
}

/** Playground 扩展 catalog（含 StatusBadge 等自定义组件） */
export function loadPlaygroundExtendedCatalog(): Record<string, unknown> {
  if (cachedPlaygroundExtendedCatalog) return cachedPlaygroundExtendedCatalog;
  const raw = readFileSync(resolvePlaygroundExtendedCatalogPath(), 'utf-8');
  cachedPlaygroundExtendedCatalog = JSON.parse(raw) as Record<string, unknown>;
  return cachedPlaygroundExtendedCatalog;
}

function injectCustomComponentsIntoDocumentSchema(
  documentSchema: Record<string, unknown>,
): Record<string, unknown> {
  const extended = loadPlaygroundExtendedCatalog();
  const customComponents = extended.components as Record<string, unknown> | undefined;
  if (!customComponents) return documentSchema;

  const cloned = structuredClone(documentSchema) as Record<string, unknown>;
  const surfaceUpdate = (cloned.properties as Record<string, unknown>)
    .surfaceUpdate as Record<string, unknown>;
  const components = surfaceUpdate.properties as Record<string, unknown>;
  const items = components.components as Record<string, unknown>;
  const itemProps = items.items as Record<string, unknown>;
  const itemProperties = itemProps.properties as Record<string, unknown>;
  const componentWrapper = itemProperties.component as Record<string, unknown>;
  const componentProps = componentWrapper.properties as Record<string, unknown>;

  for (const [name, schema] of Object.entries(customComponents)) {
    componentProps[name] = schema;
  }

  return cloned;
}

/** 加载单条 A2UI 消息的 JSON Schema（带 standard catalog） */
export function loadA2uiMessageSchema(): Record<string, unknown> {
  if (cachedMessageSchema) return cachedMessageSchema;
  const raw = readFileSync(resolveA2uiSchemaPath(), 'utf-8');
  cachedMessageSchema = JSON.parse(raw) as Record<string, unknown>;
  return cachedMessageSchema;
}

/**
 * 供 LLM structured output 使用的「完整文档」Schema：
 * playground mock 将 beginRendering / dataModelUpdate / surfaceUpdate 合并在同一 JSON 对象中。
 */
export function buildA2uiDocumentSchema(): Record<string, unknown> {
  const messageSchema = loadA2uiMessageSchema();
  const properties = messageSchema.properties as Record<string, unknown>;
  const dataModelUpdate = structuredClone(
    properties.dataModelUpdate,
  ) as Record<string, unknown>;
  dataModelUpdate.required = ['surfaceId', 'contents'];
  dataModelUpdate.description =
    'Updates the data model for a surface. surfaceId MUST match beginRendering.surfaceId.';

  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      beginRendering: properties.beginRendering,
      dataModelUpdate,
      surfaceUpdate: properties.surfaceUpdate,
    },
    required: ['beginRendering', 'surfaceUpdate'],
  };

  return injectCustomComponentsIntoDocumentSchema(schema);
}

/** 多轮微调：增量文档 Schema（字段均可选，至少一项） */
export function buildA2uiRefineDocumentSchema(): Record<string, unknown> {
  const messageSchema = loadA2uiMessageSchema();
  const properties = messageSchema.properties as Record<string, unknown>;
  const dataModelUpdate = structuredClone(
    properties.dataModelUpdate,
  ) as Record<string, unknown>;
  dataModelUpdate.required = ['surfaceId', 'contents'];

  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      beginRendering: properties.beginRendering,
      dataModelUpdate,
      surfaceUpdate: properties.surfaceUpdate,
      deleteSurface: properties.deleteSurface,
    },
    minProperties: 1,
  };

  return injectCustomComponentsIntoDocumentSchema(schema);
}
