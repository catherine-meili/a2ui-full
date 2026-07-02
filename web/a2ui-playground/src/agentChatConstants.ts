/** 与 server mockCatalog COMPOSITE_SCENARIO_MOCK_IDS 保持一致 */
export const COMPOSITE_SCENARIO_MOCK_IDS = [
  'local-update-button',
  'column-three-text',
  'nested-layout',
  'product-card-binding',
  'binding-profile',
  'shopping-cart',
] as const;

export type StreamSourceMode = 'server' | 'local' | 'llm';

export const STREAM_SOURCE_OPTIONS: { value: StreamSourceMode; label: string }[] = [
  { value: 'llm', label: 'LLM Agent（自然语言 / 图片）' },
  { value: 'server', label: 'Server 模拟（SSE · JSONL）' },
  { value: 'local', label: '本地回放（无网络）' },
];

export function pickRandomCompositeMockId(): string {
  const index = Math.floor(Math.random() * COMPOSITE_SCENARIO_MOCK_IDS.length);
  return COMPOSITE_SCENARIO_MOCK_IDS[index]!;
}
