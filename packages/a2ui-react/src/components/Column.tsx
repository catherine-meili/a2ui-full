import React, { Children, cloneElement, isValidElement } from 'react';

export type ColumnDistribution =
  | 'start'
  | 'center'
  | 'end'
  | 'spaceBetween'
  | 'spaceAround'
  | 'spaceEvenly';

export type ColumnAlignment = 'start' | 'center' | 'end' | 'stretch';

export interface ColumnProps {
  id?: string;
  children?: React.ReactNode;
  distribution?: ColumnDistribution;
  alignment?: ColumnAlignment;
}

const distributionMap: Record<ColumnDistribution, React.CSSProperties['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  spaceBetween: 'space-between',
  spaceAround: 'space-around',
  spaceEvenly: 'space-evenly',
};

const alignmentMap: Record<ColumnAlignment, React.CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};

export const Column: React.FC<ColumnProps> = ({
  id,
  children,
  distribution = 'start',
  alignment = 'stretch',
}) => {
  const normalizedChildren = Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (child.key != null) return child;

    const childId = (child.props as { id?: string }).id;
    return childId ? cloneElement(child, { key: childId }) : child;
  });

  return (
    <div
      id={id}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: distributionMap[distribution] ?? 'flex-start',
        alignItems: alignmentMap[alignment] ?? 'stretch',
        width: '100%',
      }}
    >
      {normalizedChildren}
    </div>
  );
};
