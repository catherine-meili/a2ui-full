import type { A2UIMessage, Component, DataEntry, DataModelUpdate } from '../parser';

function mergeContents(base: DataEntry[], delta: DataEntry[]): DataEntry[] {
  const byKey = new Map(base.map((entry) => [entry.key, entry]));
  for (const entry of delta) {
    byKey.set(entry.key, entry);
  }
  return [...byKey.values()];
}

function mergeDataModelUpdate(
  base: DataModelUpdate | undefined,
  delta: DataModelUpdate,
): DataModelUpdate {
  if (!base) return structuredClone(delta);

  const basePath = base.path ?? '/';
  const deltaPath = delta.path ?? '/';
  if (base.surfaceId !== delta.surfaceId || basePath !== deltaPath) {
    return structuredClone(delta);
  }

  return {
    surfaceId: delta.surfaceId,
    path: delta.path ?? base.path,
    contents: mergeContents(base.contents, delta.contents),
  };
}

function mergeSurfaceComponents(
  base: Component[] | undefined,
  delta: Component[],
): Component[] {
  const byId = new Map((base ?? []).map((component) => [component.id, component]));
  for (const component of delta) {
    byId.set(component.id, component);
  }
  return [...byId.values()];
}

function isEmptyDocument(doc: A2UIMessage): boolean {
  return !(
    doc.beginRendering ||
    doc.surfaceUpdate ||
    doc.dataModelUpdate ||
    doc.deleteSurface
  );
}

function getSurfaceId(doc: A2UIMessage): string | undefined {
  return doc.beginRendering?.surfaceId ?? doc.surfaceUpdate?.surfaceId;
}

/**
 * refine 误走或 LLM 用新 surface / deleteSurface 表示「换页」时，整页替换而非按 id 合并组件。
 */
function shouldReplaceBaseDocument(
  base: A2UIMessage,
  delta: A2UIMessage,
): boolean {
  const baseSurfaceId = getSurfaceId(base);
  if (!baseSurfaceId) return false;

  const deltaSurfaceId = getSurfaceId(delta);

  if (
    delta.beginRendering?.surfaceId &&
    delta.beginRendering.surfaceId !== baseSurfaceId
  ) {
    return true;
  }

  if (delta.deleteSurface?.surfaceId === baseSurfaceId) {
    return true;
  }

  if (
    deltaSurfaceId &&
    deltaSurfaceId !== baseSurfaceId &&
    delta.beginRendering
  ) {
    return true;
  }

  return false;
}

/** 将 base 文档与 delta 增量合并，用于多轮微调后的快照与持久化 */
export function mergeA2uiDocuments(base: A2UIMessage, delta: A2UIMessage): A2UIMessage {
  if (isEmptyDocument(base)) return structuredClone(delta);
  if (isEmptyDocument(delta)) return structuredClone(base);
  if (shouldReplaceBaseDocument(base, delta)) {
    return structuredClone(delta);
  }

  const merged = structuredClone(base);

  if (delta.beginRendering) {
    merged.beginRendering = {
      ...merged.beginRendering,
      ...delta.beginRendering,
      styles: {
        ...(merged.beginRendering?.styles ?? {}),
        ...(delta.beginRendering.styles ?? {}),
      },
    };
  }

  if (delta.dataModelUpdate) {
    merged.dataModelUpdate = mergeDataModelUpdate(
      merged.dataModelUpdate,
      delta.dataModelUpdate,
    );
  }

  if (delta.surfaceUpdate) {
    merged.surfaceUpdate = {
      surfaceId:
        delta.surfaceUpdate.surfaceId ||
        merged.surfaceUpdate?.surfaceId ||
        merged.beginRendering?.surfaceId ||
        '',
      components: mergeSurfaceComponents(
        merged.surfaceUpdate?.components,
        delta.surfaceUpdate.components,
      ),
    };
  }

  if (delta.deleteSurface) {
    merged.deleteSurface = delta.deleteSurface;
  }

  return merged;
}

/** 将 JSONL 消息列表折叠为单文档（同 id 组件后者覆盖前者） */
export function mergeMessagesToDocument(messages: A2UIMessage[]): A2UIMessage {
  let doc: A2UIMessage = {};
  for (const message of messages) {
    doc = mergeA2uiDocuments(doc, message);
  }
  return doc;
}
