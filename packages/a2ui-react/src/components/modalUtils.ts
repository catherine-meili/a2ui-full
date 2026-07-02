import type { DataModelUpdate } from 'a2ui-core';
import type { BooleanBinding } from './types';

export function normalizeOpenPathBinding(
  openPath?: BooleanBinding | string,
): BooleanBinding | undefined {
  if (!openPath) return undefined;
  if (typeof openPath === 'string') {
    const path = openPath.startsWith('/') ? openPath : `/${openPath}`;
    return { path };
  }
  if (openPath.path) {
    return {
      path: openPath.path.startsWith('/') ? openPath.path : `/${openPath.path}`,
    };
  }
  return openPath.literalBoolean !== undefined ? openPath : undefined;
}

/** Build a dataModelUpdate that sets a boolean at an absolute path (e.g. /deleteModalOpen or /ui/deleteModalOpen). */
export function buildBooleanPathDataModelUpdate(
  surfaceId: string,
  absolutePath: string,
  value: boolean,
): DataModelUpdate {
  const normalized = absolutePath.startsWith('/') ? absolutePath : `/${absolutePath}`;
  const segments = normalized.split('/').filter(Boolean);

  if (segments.length <= 1) {
    return {
      surfaceId,
      contents: [{ key: segments[0] ?? normalized.slice(1), valueBoolean: value }],
    };
  }

  const key = segments[segments.length - 1];
  const parentPath = `/${segments.slice(0, -1).join('/')}`;
  return {
    surfaceId,
    path: parentPath,
    contents: [{ key, valueBoolean: value }],
  };
}
