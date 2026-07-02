import { readFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { A2UIMessage } from 'a2ui-core';

export interface MockCatalogEntry {
  id: string;
  label: string;
  description: string;
  document: string;
}

interface CatalogFile {
  mocks: MockCatalogEntry[];
}

const __dirname = dirname(fileURLToPath(import.meta.url));

/** 解析 mock/ 目录（cwd 为仓库根或 server 包均可） */
export function resolveMockDir(): string {
  const candidates = [
    join(process.cwd(), 'packages/a2ui-core/mock'),
    join(process.cwd(), '../../packages/a2ui-core/mock'),
    join(__dirname, '../../../../packages/a2ui-core/mock'),
  ];

  for (const dir of candidates) {
    if (existsSync(join(dir, 'catalog.json'))) {
      return dir;
    }
  }

  throw new Error(
    '找不到 packages/a2ui-core/mock — 请在仓库根目录或 server/a2ui-playground-server 下启动服务',
  );
}

let catalogCache: CatalogFile | null = null;

/** 复合场景 mock（排除 simple-text 等原子级演示） */
export const COMPOSITE_SCENARIO_MOCK_IDS = [
  'agent-callback',
  'local-update-button',
  'column-three-text',
  'nested-layout',
  'product-card-binding',
  'binding-profile',
  'shopping-cart',
] as const;

export type CompositeScenarioMockId = (typeof COMPOSITE_SCENARIO_MOCK_IDS)[number];

export function pickRandomCompositeMockId(): CompositeScenarioMockId {
  const index = Math.floor(Math.random() * COMPOSITE_SCENARIO_MOCK_IDS.length);
  return COMPOSITE_SCENARIO_MOCK_IDS[index]!;
}

export function getCatalogEntry(mockId: string): MockCatalogEntry | undefined {
  return loadCatalog().find((mock) => mock.id === mockId);
}

export function loadCatalog(): MockCatalogEntry[] {
  if (!catalogCache) {
    const dir = resolveMockDir();
    const raw = readFileSync(join(dir, 'catalog.json'), 'utf-8');
    catalogCache = JSON.parse(raw) as CatalogFile;
  }
  return catalogCache.mocks;
}

export function loadMockDocument(mockId: string): A2UIMessage {
  const entry = loadCatalog().find((mock) => mock.id === mockId);
  if (!entry) {
    throw new Error(`未知的 mock id: ${mockId}`);
  }

  const dir = resolveMockDir();
  const raw = readFileSync(join(dir, entry.document), 'utf-8');
  return JSON.parse(raw) as A2UIMessage;
}

export function pickMockIdFromInput(input: string): string | undefined {
  const text = input.toLowerCase();

  if (/cart|购物|checkout|购物车/.test(text)) return 'shopping-cart';
  if (/profile|绑定|binding|用户/.test(text)) return 'binding-profile';
  if (/product|商品|卡片/.test(text)) return 'product-card-binding';
  if (/local|更新|update|按钮/.test(text)) return 'local-update-button';
  if (/column|三.*text|三列/.test(text)) return 'column-three-text';
  if (/nested|嵌套|layout/.test(text)) return 'nested-layout';
  if (/simple|简单|hello/.test(text)) return 'simple-text';

  return undefined;
}
