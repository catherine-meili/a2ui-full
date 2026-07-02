import React from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { StringBinding } from './types';
import { resolveString } from './utils';

export type StatusBadgeVariant =
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral';

export interface StatusBadgeProps {
  id?: string;
  label: StringBinding;
  variant?: StatusBadgeVariant;
}

const variantStyles: Record<
  StatusBadgeVariant,
  { backgroundColor: string; color: string; borderColor: string }
> = {
  success: {
    backgroundColor: '#f6ffed',
    color: '#389e0d',
    borderColor: '#b7eb8f',
  },
  warning: {
    backgroundColor: '#fffbe6',
    color: '#d48806',
    borderColor: '#ffe58f',
  },
  error: {
    backgroundColor: '#fff2f0',
    color: '#cf1322',
    borderColor: '#ffccc7',
  },
  info: {
    backgroundColor: '#e6f4ff',
    color: '#0958d9',
    borderColor: '#91caff',
  },
  neutral: {
    backgroundColor: '#fafafa',
    color: '#595959',
    borderColor: '#d9d9d9',
  },
};

/** Playground 扩展组件：彩色状态标签（pill），用于订单/物流/审批等状态展示 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  id,
  label,
  variant = 'neutral',
}) => {
  const dataModel = useA2uiDataModel();
  const text = resolveString(label, dataModel);
  const colors = variantStyles[variant] ?? variantStyles.neutral;

  return (
    <span
      id={id}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 500,
        lineHeight: '20px',
        border: `1px solid ${colors.borderColor}`,
        backgroundColor: colors.backgroundColor,
        color: colors.color,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  );
};
