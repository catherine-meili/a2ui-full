import type { A2UIMessage } from 'a2ui-core';

const BUTTON_PROP_KEYS = new Set(['primary', 'action', 'child']);

/** LLM 常漏写 Button.child 对应的 Text 节点；按 action.name 推断默认文案 */
const BUTTON_ACTION_LABELS: Record<string, string> = {
  addToCart: '加入购物车',
  checkout: '去结算',
  buyNow: '立即购买',
  applyDiscount: '应用优惠',
  confirmDelete: '确认删除',
  closeDeleteModal: '取消',
  openDeleteModal: '删除账户',
  submitDeliveryFeedback: '提交评价',
  updateMessage: '更新文案',
};

function inferButtonLabelText(
  childId: string,
  action: unknown,
): string {
  if (action && typeof action === 'object' && !Array.isArray(action)) {
    const actionName = (action as { name?: unknown }).name;
    if (typeof actionName === 'string' && BUTTON_ACTION_LABELS[actionName]) {
      return BUTTON_ACTION_LABELS[actionName];
    }
  }

  const slug = childId.replace(/-(label|text|btn-label|button-text)$/i, '');
  if (slug.includes('add-to-cart') || slug.includes('addtocart')) return '加入购物车';
  if (slug.includes('checkout')) return '去结算';
  if (slug.includes('buy')) return '立即购买';

  return '确定';
}

/** 为 Button.child 指向但缺失的 Text 子组件自动补全，避免按钮空白 */
export function ensureButtonChildComponents(
  components: NonNullable<A2UIMessage['surfaceUpdate']>['components'],
): NonNullable<A2UIMessage['surfaceUpdate']>['components'] {
  const byId = new Set(components.map((entry) => entry.id));
  const additions: typeof components = [];

  for (const entry of components) {
    const buttonProps = entry.component.Button;
    if (!buttonProps || typeof buttonProps !== 'object' || Array.isArray(buttonProps)) {
      continue;
    }

    const childId = (buttonProps as { child?: unknown }).child;
    if (typeof childId !== 'string' || !childId || byId.has(childId)) {
      continue;
    }

    const action = (buttonProps as { action?: unknown }).action;
    additions.push({
      id: childId,
      component: {
        Text: {
          text: { literalString: inferButtonLabelText(childId, action) },
          usageHint: 'body',
        },
      },
    });
    byId.add(childId);
  }

  return additions.length > 0 ? [...components, ...additions] : components;
}

/** 从文档或上下文推断 surfaceId */
export function resolveDocumentSurfaceId(
  doc: A2UIMessage,
  fallbackSurfaceId?: string,
): string | undefined {
  return (
    doc.beginRendering?.surfaceId ??
    doc.surfaceUpdate?.surfaceId ??
    doc.dataModelUpdate?.surfaceId ??
    doc.deleteSurface?.surfaceId ??
    fallbackSurfaceId
  );
}

/** 将误放在 component 根级的 Button props（如 primary）合并进 Button 对象 */
export function normalizeComponentObject(
  component: Record<string, unknown>,
): Record<string, unknown> {
  const buttonProps = component.Button;
  if (!buttonProps || typeof buttonProps !== 'object' || Array.isArray(buttonProps)) {
    return component;
  }

  const merged = { ...(buttonProps as Record<string, unknown>) };
  let changed = false;

  for (const [key, value] of Object.entries(component)) {
    if (key === 'Button') continue;
    if (BUTTON_PROP_KEYS.has(key)) {
      merged[key] = value;
      changed = true;
    }
  }

  return changed ? { Button: merged } : component;
}

function normalizeSurfaceUpdate(
  surfaceUpdate: NonNullable<A2UIMessage['surfaceUpdate']>,
  surfaceId: string,
): NonNullable<A2UIMessage['surfaceUpdate']> {
  const normalizedComponents = ensureButtonChildComponents(
    surfaceUpdate.components.map((entry) => ({
      ...entry,
      component: normalizeComponentObject(entry.component as Record<string, unknown>),
    })),
  );

  return {
    ...surfaceUpdate,
    surfaceId: surfaceUpdate.surfaceId ?? surfaceId,
    components: normalizedComponents,
  };
}

function normalizeDataModelUpdate(
  dataModelUpdate: NonNullable<A2UIMessage['dataModelUpdate']>,
  surfaceId: string,
): NonNullable<A2UIMessage['dataModelUpdate']> {
  const path = dataModelUpdate.path?.trim();
  const normalizedPath =
    path && path !== '/' ? (path.startsWith('/') ? path : `/${path}`) : path;

  return {
    ...dataModelUpdate,
    surfaceId: dataModelUpdate.surfaceId ?? surfaceId,
    ...(normalizedPath !== undefined ? { path: normalizedPath } : {}),
    contents: dataModelUpdate.contents,
  };
}

function normalizeBeginRendering(
  beginRendering: NonNullable<A2UIMessage['beginRendering']>,
  surfaceId: string,
): NonNullable<A2UIMessage['beginRendering']> {
  return {
    ...beginRendering,
    surfaceId: beginRendering.surfaceId ?? surfaceId,
  };
}

/**
 * 修正 LLM 常见输出问题：缺失 surfaceId、Button.primary 位置错误、surfaceId 不一致等。
 * 在 documentToMessages 之前调用。
 */
export function normalizeA2uiDocument(
  doc: A2UIMessage,
  options: { fallbackSurfaceId?: string } = {},
): A2UIMessage {
  const surfaceId = resolveDocumentSurfaceId(doc, options.fallbackSurfaceId);
  if (!surfaceId) return doc;

  const normalized: A2UIMessage = { ...doc };

  if (normalized.beginRendering) {
    normalized.beginRendering = normalizeBeginRendering(
      normalized.beginRendering,
      surfaceId,
    );
  }

  if (normalized.dataModelUpdate) {
    normalized.dataModelUpdate = normalizeDataModelUpdate(
      normalized.dataModelUpdate,
      surfaceId,
    );
  }

  if (normalized.surfaceUpdate) {
    normalized.surfaceUpdate = normalizeSurfaceUpdate(
      normalized.surfaceUpdate,
      surfaceId,
    );
  }

  if (normalized.deleteSurface && !normalized.deleteSurface.surfaceId) {
    normalized.deleteSurface = {
      ...normalized.deleteSurface,
      surfaceId,
    };
  }

  const canonicalSurfaceId =
    normalized.beginRendering?.surfaceId ??
    normalized.surfaceUpdate?.surfaceId ??
    surfaceId;

  if (normalized.beginRendering) {
    normalized.beginRendering.surfaceId = canonicalSurfaceId;
  }
  if (normalized.surfaceUpdate) {
    normalized.surfaceUpdate.surfaceId = canonicalSurfaceId;
  }
  if (normalized.dataModelUpdate) {
    normalized.dataModelUpdate.surfaceId = canonicalSurfaceId;
  }

  return normalized;
}
