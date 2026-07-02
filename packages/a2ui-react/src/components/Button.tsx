import React from 'react';
import { dispatchA2uiAction } from '../action';
import { A2UI_PRIMARY_VAR } from '../theme';
import type { ActionDefinition } from './types';
import { findChildById } from './layoutUtils';

export interface ButtonProps {
  id?: string;
  child: string;
  primary?: boolean;
  action: ActionDefinition;
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  id,
  child,
  primary = false,
  action,
  children,
}) => {
  const label = findChildById(children, child);

  const handleClick = () => {
    dispatchA2uiAction({
      action,
      sourceComponentId: id,
    });
  };

  return (
    <button
      id={id}
      type="button"
      data-a2ui-interactive="true"
      onClick={handleClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px 16px',
        borderRadius: 6,
        border: primary ? `1px solid ${A2UI_PRIMARY_VAR}` : '1px solid #d9d9d9',
        backgroundColor: primary ? A2UI_PRIMARY_VAR : '#fff',
        color: primary ? '#fff' : '#333',
        fontWeight: 500,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
};
