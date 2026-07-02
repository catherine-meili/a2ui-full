import React from 'react';

export type DividerAxis = 'horizontal' | 'vertical';

export interface DividerProps {
  id?: string;
  axis?: DividerAxis;
}

export const Divider: React.FC<DividerProps> = ({ id, axis = 'horizontal' }) => {
  const isHorizontal = axis === 'horizontal';

  return (
    <div
      id={id}
      role="separator"
      aria-orientation={axis}
      style={
        isHorizontal
          ? {
              display: 'block',
              width: '100%',
              alignSelf: 'stretch',
              flexShrink: 0,
              height: 0,
              minHeight: 0,
              border: 'none',
              borderTop: '1px solid #d9d9d9',
              margin: 0,
              padding: 0,
            }
          : {
              display: 'block',
              width: 0,
              minWidth: 0,
              alignSelf: 'stretch',
              flexShrink: 0,
              height: 'auto',
              border: 'none',
              borderLeft: '1px solid #d9d9d9',
              margin: 0,
              padding: 0,
            }
      }
    />
  );
};
