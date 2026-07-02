import React, { Children, cloneElement, isValidElement } from 'react';

export type RowDistribution =
  | 'start'
  | 'center'
  | 'end'
  | 'spaceBetween'
  | 'spaceAround'
  | 'spaceEvenly';

export type RowAlignment = 'start' | 'center' | 'end' | 'stretch';

export interface RowProps {
  id?: string;
  children?: React.ReactNode;
  distribution?: RowDistribution;
  alignment?: RowAlignment;
}

const distributionMap: Record<RowDistribution, React.CSSProperties['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  spaceBetween: 'space-between',
  spaceAround: 'space-around',
  spaceEvenly: 'space-evenly',
};

const alignmentMap: Record<RowAlignment, React.CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};

export const Row: React.FC<RowProps> = ({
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
        flexDirection: 'row',
        justifyContent: distributionMap[distribution] ?? 'flex-start',
        alignItems: alignmentMap[alignment] ?? 'stretch',
        width: '100%',
        gap: 16,
      }}
    >
      {normalizedChildren}
    </div>
  );
};
