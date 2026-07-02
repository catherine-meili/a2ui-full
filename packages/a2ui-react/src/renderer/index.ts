import React from "react";
import type { ComponentTree, DataModel, TreeNode } from "a2ui-core";
import { StreamFade } from "../components/StreamFade";
import { A2uiDataModelProvider } from "../context/DataModelContext";
import { A2UI_COMPONENT_ID_ATTR } from "../pickTarget";

export interface RenderComponentTreeOptions {
  onMarkMounted?: (componentId: string) => void;
  /** Surface data model for runtime path binding fallback in leaf components */
  dataModel?: DataModel;
  /** Playground 点选微调：高亮当前选中的组件 id */
  pickedComponentId?: string | null;
}

function wrapPickTarget(
  element: React.ReactElement,
  componentId: string,
  pickedComponentId?: string | null,
): React.ReactElement {
  return React.createElement(
    "span",
    {
      [A2UI_COMPONENT_ID_ATTR]: componentId,
      ...(pickedComponentId === componentId
        ? { "data-a2ui-picked": "true" }
        : {}),
      style: { display: "contents" },
    },
    element,
  );
}

function renderTreeNode(
  node: TreeNode,
  options?: RenderComponentTreeOptions,
): React.ReactElement | null {
  const vnode = node._vnode;

  if (
    !vnode ||
    typeof vnode !== "object" ||
    !("type" in vnode) ||
    !vnode.type
  ) {
    return null;
  }

  const element = vnode as React.ReactElement;
  const { children: _protocolChildren, ...restProps } = element.props as Record<
    string,
    unknown
  >;
  // 协议 children: { explicitList } 不得传入 React 组件
  delete restProps.children;
  const type = element.type as React.ComponentType<Record<string, unknown>>;

  const inner =
    node.children.length === 0
      ? React.createElement(type, {
          ...restProps,
          id: node.componentId,
        })
      : React.createElement(
          type,
          {
            ...restProps,
            id: node.componentId,
          },
          ...node.children
            .map((child) => {
              const rendered = renderTreeNode(child, options);
              if (!rendered) return null;
              return React.cloneElement(rendered, { key: child.componentId });
            })
            .filter((child): child is React.ReactElement => child != null),
        );

  const pickTarget = wrapPickTarget(
    inner,
    node.componentId,
    options?.pickedComponentId,
  );

  const hasMounted = node.hasMounted ?? true;

  if (hasMounted) {
    return pickTarget;
  }

  if (options?.onMarkMounted) {
    return React.createElement(StreamFade, {
      componentId: node.componentId,
      hasMounted: false,
      onMounted: options.onMarkMounted,
      children: pickTarget,
    });
  }
  return pickTarget;
}

/** 将 ComponentTree 递归渲染为单个 React 元素 */
export function renderComponentTree(
  tree: ComponentTree,
  options?: RenderComponentTreeOptions,
): React.ReactElement | null {
  const element = renderTreeNode(tree.root, options);
  if (!element) return null;

  if (!options?.dataModel) {
    return element;
  }

  return React.createElement(A2uiDataModelProvider, {
    dataModel: options.dataModel,
    children: element,
  });
}
