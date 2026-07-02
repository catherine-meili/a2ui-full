import React from 'react';
import type { FlexAlignment } from './types';
import { alignmentMap } from './utils';
import { normalizeFlexChildren } from './layoutUtils';

export type ListDirection = 'vertical' | 'horizontal';

export interface ListProps {
  id?: string;
  children?: React.ReactNode;
  direction?: ListDirection;
  alignment?: FlexAlignment;
}

export const List: React.FC<ListProps> = ({
  id,
  children,
  direction = 'vertical',
  alignment = 'stretch',
}) => {
  const isHorizontal = direction === 'horizontal';

  return (
    <div
      id={id}
      role="list"
      style={{
        display: 'flex',
        flexDirection: isHorizontal ? 'row' : 'column',
        alignItems: alignmentMap[alignment] ?? 'stretch',
        width: '100%',
        gap: isHorizontal ? 16 : 8,
      }}
    >
      {normalizeFlexChildren(children)}
    </div>
  );
};
