import type { HydrateNode } from "../store";

export interface TreeNode extends HydrateNode {
  /** 从协议 children.explicitList 解析出的子组件 id 列表 */
  childIds: string[];
  /** 组装后的子节点（按 explicitList 顺序） */
  children: TreeNode[];
}

export interface ComponentTree {
  root: TreeNode;
  nodes: Record<string, TreeNode>;
}

interface ProtocolComponentPayload {
  component?: Record<
    string,
    {
      children?: { explicitList?: string[] };
      child?: string;
      tabItems?: Array<{ child?: string }>;
      entryPointChild?: string;
      contentChild?: string;
    }
  >;
}

/** 从 HydrateNode.protocal 中提取子组件 id 列表（explicitList / child / tabItems / Modal refs） */
export function extractChildIds(protocal: string): string[] {
  try {
    const parsed = JSON.parse(protocal) as ProtocolComponentPayload;
    const component = parsed.component;
    if (!component) return [];

    const componentName = Object.keys(component)[0];
    if (!componentName) return [];

    const props = component[componentName];
    if (!props) return [];

    const explicitList = props.children?.explicitList;
    if (Array.isArray(explicitList)) return explicitList;

    if (typeof props.child === "string") return [props.child];

    if (Array.isArray(props.tabItems)) {
      return props.tabItems
        .map((item) => item.child)
        .filter((id): id is string => typeof id === "string");
    }

    const modalChildIds = [props.entryPointChild, props.contentChild].filter(
      (id): id is string => typeof id === "string",
    );
    if (modalChildIds.length > 0) return modalChildIds;

    return [];
  } catch {
    return [];
  }
}

/**
 * 将扁平 hydrateNodes 按 children.explicitList 组装为组件树。
 * rootId 默认取 hydrateNodes[0]（与 surfaceUpdate 第一条 component 为 root 的约定一致）。
 */
export function buildComponentTree(
  hydrateNodes: HydrateNode[],
  rootId?: string,
): ComponentTree {
  if (hydrateNodes.length === 0) {
    throw new Error("No hydrate nodes provided for tree building");
  }

  const nodes: Record<string, TreeNode> = {};

  for (const node of hydrateNodes) {
    nodes[node.componentId] = {
      ...node,
      childIds: extractChildIds(node.protocal),
      children: [],
    };
  }

  const rootComponentId = rootId ?? hydrateNodes[0].componentId;
  const root = nodes[rootComponentId];

  if (!root) {
    throw new Error(
      `Root component "${rootComponentId}" not found in tree building`,
    );
  }

  const attachChildren = (treeNode: TreeNode): void => {
    treeNode.children = treeNode.childIds
      .map((id) => nodes[id])
      .filter((child): child is TreeNode => child != null);

    for (const child of treeNode.children) {
      attachChildren(child);
    }
  };

  attachChildren(root);
  return { root, nodes };
}
