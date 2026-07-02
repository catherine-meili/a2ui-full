import React, { Children, cloneElement, isValidElement } from 'react';

/** Ensure list children have stable keys from their component id prop. */
export function normalizeFlexChildren(children: React.ReactNode): React.ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (child.key != null) return child;

    const childId = (child.props as { id?: string }).id;
    return childId ? cloneElement(child, { key: childId }) : child;
  });
}

/** Find a rendered child by its A2UI component id prop (searches nested wrappers). */
export function findChildById(
  children: React.ReactNode,
  childId?: string,
): React.ReactElement | null {
  if (!childId) return null;

  let found: React.ReactElement | null = null;

  const walk = (nodes: React.ReactNode): void => {
    if (found) return;
    Children.forEach(nodes, (child) => {
      if (found || !isValidElement(child)) return;
      if ((child.props as { id?: string }).id === childId) {
        found = child;
        return;
      }
      walk((child.props as { children?: React.ReactNode }).children);
    });
  };

  walk(children);
  return found;
}
