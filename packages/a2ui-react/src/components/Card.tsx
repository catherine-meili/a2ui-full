import React from 'react';
import { findChildById, normalizeFlexChildren } from './layoutUtils';

export interface CardProps {
  id?: string;
  child?: string;
  children?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ id, child, children }) => {
  const content = child ? findChildById(children, child) : normalizeFlexChildren(children);

  return (
    <div
      id={id}
      style={{
        borderRadius: 12,
        border: '1px solid #e8e8e8',
        backgroundColor: '#fff',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
        overflow: 'hidden',
        padding: 16,
      }}
    >
      {content}
    </div>
  );
};
