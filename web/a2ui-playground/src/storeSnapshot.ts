import type { A2uiStoreState, HydrateNode } from "a2ui-core";

export interface StoreViewSnapshot {
  surfaceMap: Record<
    string,
    {
      surfaceId: string;
      beginrender: boolean;
      rootNodeId: string;
    }
  >;
  hydrateNodeMap: Record<
    string,
    {
      componentId: string;
      ownerSurfaceId: string;
      hasMounted: boolean;
      vnodeSummary: string;
      protocal: unknown;
    }
  >;
  dataModelMap: A2uiStoreState["dataModelMap"];
  errors: ReturnType<A2uiStoreState["getErrors"]>;
  renderMapKeys: string[];
}

function summarizeVnode(vnode: HydrateNode["_vnode"]): string {
  if (!vnode || typeof vnode !== "object") return String(vnode);

  if ("type" in vnode) {
    const type = (vnode as { type?: unknown }).type;
    if (typeof type === "string") return type;
    if (typeof type === "function") return type.name || "Component";
  }

  const keys = Object.keys(vnode as object);
  if (keys.length === 1) return keys[0];
  return `{${keys.join(", ")}}`;
}

function parseProtocal(protocal: string): unknown {
  try {
    return JSON.parse(protocal);
  } catch {
    return protocal;
  }
}

export function buildStoreViewSnapshot(
  state: A2uiStoreState,
): StoreViewSnapshot {
  const surfaceMap = Object.fromEntries(
    Object.entries(state.surfaceMap).map(([id, surface]) => [
      id,
      {
        surfaceId: surface.surfaceId,
        beginrender: surface.beginrender,
        rootNodeId: surface.rootNode.componentId,
      },
    ]),
  );

  const hydrateNodeMap = Object.fromEntries(
    Object.entries(state.hydrateNodeMap).map(([id, node]) => [
      id,
      {
        componentId: node.componentId,
        ownerSurfaceId: node.ownerSurfaceId,
        hasMounted: node.hasMounted ?? true,
        vnodeSummary: summarizeVnode(node._vnode),
        protocal: parseProtocal(node.protocal),
      },
    ]),
  );

  return {
    surfaceMap,
    hydrateNodeMap,
    dataModelMap: state.dataModelMap,
    errors: state.getErrors(),
    renderMapKeys: state.renderMap ? Object.keys(state.renderMap) : [],
  };
}
