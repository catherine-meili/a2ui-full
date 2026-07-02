import { a2uiParser } from 'a2ui-core';
import { surfaceStylesToCss } from 'a2ui-react';
import type React from 'react';
import { buildStoreViewSnapshot, type StoreViewSnapshot } from '../storeSnapshot';
import { PLAYGROUND_DEFAULT_PRIMARY } from './constants';

/** 预览容器样式：沿用 surface 样式，但主色固定为 Playground 默认蓝 */
export function playgroundSurfacePreviewStyle(
  styles: Record<string, unknown> | undefined,
): React.CSSProperties {
  const { primaryColor: _ignoredPrimary, ...stylesWithoutPrimary } = styles ?? {};
  return {
    ...surfaceStylesToCss(stylesWithoutPrimary),
    '--a2ui-primary-color': PLAYGROUND_DEFAULT_PRIMARY,
  } as React.CSSProperties;
}

/** 从 a2uiParser Store 读取当前快照，供 Store 弹窗展示 */
export function readStoreSnapshot(): StoreViewSnapshot | null {
  const store = a2uiParser.getStore();
  if (!store) return null;
  return buildStoreViewSnapshot(store.getState());
}

/** 流式回放结束后标记全部 hydrate 节点已挂载，避免 StreamFade 一直占位 */
export function markAllHydrateNodesMounted(): void {
  const store = a2uiParser.getStore();
  if (!store) return;

  for (const componentId of Object.keys(store.getState().hydrateNodeMap)) {
    a2uiParser.markHydrateNodeMounted(componentId);
  }
}
