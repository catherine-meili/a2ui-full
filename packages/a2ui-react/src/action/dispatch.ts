import {
  a2uiParser,
  resolveBindings,
  type DataModel,
  type DataModelUpdate,
} from "a2ui-core";
import type { ActionContextEntry } from "../components/types";
import type {
  A2uiActionEventDetail,
  DispatchA2uiActionParams,
  ExtendedActionDefinition,
  UserActionPayload,
} from "./types";

const ACTION_EVENT = "a2ui:action";
const USER_ACTION_EVENT = "a2ui:userAction";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Resolved binding → plain JSON for userAction.context */
export function boundValueToPlain(value: unknown): unknown {
  if (!isPlainObject(value)) return value;

  if (value.literalString !== undefined) return value.literalString;
  if (value.literalNumber !== undefined) return value.literalNumber;
  if (value.literalBoolean !== undefined) return value.literalBoolean;
  if (value.literalArray !== undefined) return value.literalArray;

  const resolved: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    resolved[key] = boundValueToPlain(nested);
  }
  return resolved;
}

export function resolveActionContext(
  context: ActionContextEntry[] | undefined,
  dataModel: DataModel,
): Record<string, unknown> {
  if (!context?.length) return {};

  const result: Record<string, unknown> = {};
  for (const entry of context) {
    const resolved = resolveBindings(entry.value, dataModel);
    result[entry.key] = boundValueToPlain(resolved);
  }
  return result;
}

export function resolveSurfaceId(
  explicitSurfaceId?: string,
  sourceComponentId?: string,
): string | undefined {
  if (explicitSurfaceId) return explicitSurfaceId;

  const store = a2uiParser.getStore();
  if (sourceComponentId && store) {
    const node = store.getState().getHydrateNode(sourceComponentId);
    if (node?.ownerSurfaceId) return node.ownerSurfaceId;
  }

  return a2uiParser.getContext().surfaceId;
}

export function buildUserActionPayload(params: {
  action: ExtendedActionDefinition;
  sourceComponentId: string;
  surfaceId: string;
}): UserActionPayload {
  const dataModel = a2uiParser.getDataModel(params.surfaceId);
  return {
    name: params.action.name,
    surfaceId: params.surfaceId,
    sourceComponentId: params.sourceComponentId,
    timestamp: new Date().toISOString(),
    context: resolveActionContext(params.action.context, dataModel),
  };
}

/** Apply local update using the same parser path as server dataModelUpdate 使用与服务器dataModelUpdate相同的解析器路径应用本地更新 */
export function applyLocalDataModelUpdate(update: DataModelUpdate): void {
  a2uiParser.parseMessage({ dataModelUpdate: update });
}

function resolveHandler(
  action: ExtendedActionDefinition,
): "userAction" | "localDataModelUpdate" {
  return action.handler ?? "userAction";
}

/**
 * Route a component action: localDataModelUpdate → parseMessage;
 * userAction → CustomEvent for host / A2A.
 */
export function dispatchA2uiAction(
  params: DispatchA2uiActionParams,
): A2uiActionEventDetail {
  const { action, sourceComponentId } = params;
  const handler = resolveHandler(action);
  const surfaceId = resolveSurfaceId(params.surfaceId, sourceComponentId);

  const detail: A2uiActionEventDetail = {
    handler,
    name: action.name,
    sourceComponentId,
    surfaceId,
    context: action.context,
  };

  if (handler === "localDataModelUpdate") {
    const update = action.dataModelUpdate;
    if (!update) {
      throw new Error(
        `Action "${action.name}" uses handler localDataModelUpdate but action.dataModelUpdate is missing`,
      );
    }
    applyLocalDataModelUpdate(update);
    detail.localDataModelUpdate = update;
  } else {
    if (!surfaceId || !sourceComponentId) {
      throw new Error(
        `Action "${action.name}" uses handler userAction but surfaceId or sourceComponentId could not be resolved`,
      );
    }
    const userAction = buildUserActionPayload({
      action,
      sourceComponentId,
      surfaceId,
    });
    detail.userAction = userAction;
    window.dispatchEvent(
      new CustomEvent(USER_ACTION_EVENT, { detail: { userAction } }),
    );
  }

  window.dispatchEvent(new CustomEvent(ACTION_EVENT, { detail }));

  return detail;
}

/** Playground helper: log userAction; local updates are already applied in dispatch  Playground helper：日志userAction；已经在分派中应用了本地更新*/
export function createDefaultActionListener(options?: {
  onUserAction?: (payload: UserActionPayload) => void;
  onLocalUpdate?: (update: DataModelUpdate) => void;
}): () => void {
  const onAction = (event: Event) => {
    const detail = (event as CustomEvent<A2uiActionEventDetail>).detail;
    if (!detail) return;

    if (
      detail.handler === "localDataModelUpdate" &&
      detail.localDataModelUpdate
    ) {
      options?.onLocalUpdate?.(detail.localDataModelUpdate);
      return;
    }

    if (detail.userAction) {
      options?.onUserAction?.(detail.userAction);
    }
  };

  window.addEventListener(ACTION_EVENT, onAction);
  return () => window.removeEventListener(ACTION_EVENT, onAction);
}
