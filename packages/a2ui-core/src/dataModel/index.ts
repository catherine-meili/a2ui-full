import type { DataEntry, MapEntry } from "../parser";

/** Surface-scoped data model: nested plain objects built from adjacency-list updates */
export type DataModel = Record<string, unknown>;

export interface DataModelUpdatePayload {
  surfaceId: string;
  path?: string;
  contents: DataEntry[];
}

function mapEntryToValue(entry: MapEntry): unknown {
  if (entry.valueMap !== undefined) {
    const nested: DataModel = {};
    for (const mapEntry of entry.valueMap) {
      nested[mapEntry.key] = mapEntryToValue(mapEntry);
    }
    return nested;
  }

  if (entry.valueString !== undefined) return entry.valueString;
  if (entry.valueNumber !== undefined) return entry.valueNumber;
  if (entry.valueBoolean !== undefined) return entry.valueBoolean;
  return undefined;
}

/** Convert protocol contents adjacency list to a plain object */
export function contentsToObject(contents: DataEntry[]): DataModel {
  const result: DataModel = {};

  for (const entry of contents) {
    if (entry.valueMap !== undefined) {
      result[entry.key] = mapEntryToValue({ key: entry.key, valueMap: entry.valueMap });
      continue;
    }

    if (entry.valueString !== undefined) {
      result[entry.key] = entry.valueString;
    } else if (entry.valueNumber !== undefined) {
      result[entry.key] = entry.valueNumber;
    } else if (entry.valueBoolean !== undefined) {
      result[entry.key] = entry.valueBoolean;
    }
  }

  return result;
}

function cloneModel(model: DataModel): DataModel {
  return structuredClone(model);
}

function normalizePath(path?: string): string {
  if (!path || path === "/") return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

function splitPath(path: string): string[] {
  return normalizePath(path).split("/").filter(Boolean);
}

/** Read value at JSON-pointer-like absolute path (e.g. `/name`, `/user/name`) */
export function getValueAtPath(model: DataModel, path: string): unknown {
  const normalized = normalizePath(path);
  if (normalized === "/") return model;

  let current: unknown = model;
  for (const segment of splitPath(normalized)) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as DataModel)[segment];
  }

  return current;
}

function setValueAtPath(model: DataModel, path: string, value: unknown): void {
  const segments = splitPath(path);
  if (segments.length === 0) {
    return;
  }

  let current: DataModel = model;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    const next = current[segment];
    if (!next || typeof next !== "object" || Array.isArray(next)) {
      current[segment] = {};
    }
    current = current[segment] as DataModel;
  }

  current[segments[segments.length - 1]] = value;
}

/** Apply dataModelUpdate per A2UI v0.8 protocol */
export function applyDataModelUpdate(
  currentModel: DataModel,
  update: DataModelUpdatePayload,
): DataModel {
  const patch = contentsToObject(update.contents);
  const path = normalizePath(update.path);

  if (path === "/") {
    return { ...cloneModel(currentModel), ...patch };
  }

  const nextModel = cloneModel(currentModel);
  setValueAtPath(nextModel, path, patch);
  return nextModel;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isPathBinding(value: Record<string, unknown>): boolean {
  return typeof value.path === "string" && value.path.length > 0;
}

function hasLiteralBinding(value: Record<string, unknown>): boolean {
  return (
    value.literalString !== undefined ||
    value.literalBoolean !== undefined ||
    value.literalNumber !== undefined ||
    value.literalArray !== undefined
  );
}

function wrapResolvedValue(value: unknown): unknown {
  if (typeof value === "string") return { literalString: value };
  if (typeof value === "number") return { literalNumber: value };
  if (typeof value === "boolean") return { literalBoolean: value };
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return { literalArray: value };
  }
  if (value === undefined || value === null) return { literalString: "" };
  return { literalString: String(value) };
}

/**
 * Deep-resolve `{ path }` bindings in component props using the surface data model.
 * Literal bindings are preserved as-is.
 */
export function resolveBindings<T>(value: T, dataModel: DataModel): T {
  if (Array.isArray(value)) {
    return value.map((item) => resolveBindings(item, dataModel)) as T;
  }

  if (!isPlainObject(value)) {
    return value;
  }

  if (hasLiteralBinding(value)) {
    return value as T;
  }

  if (isPathBinding(value)) {
    const resolved = getValueAtPath(dataModel, value.path as string);
    return wrapResolvedValue(resolved) as T;
  }

  const resolvedObject: Record<string, unknown> = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    resolvedObject[key] = resolveBindings(nestedValue, dataModel);
  }
  return resolvedObject as T;
}

/** Resolve a single component payload `{ Text: {...} }` before renderMap invocation */
export function resolveComponentBindings(
  componentData: Record<string, unknown>,
  dataModel: DataModel,
): Record<string, unknown> {
  const componentName = Object.keys(componentData)[0];
  if (!componentName) return componentData;

  const props = componentData[componentName];
  if (!isPlainObject(props)) return componentData;

  return {
    [componentName]: resolveBindings(props, dataModel),
  };
}
